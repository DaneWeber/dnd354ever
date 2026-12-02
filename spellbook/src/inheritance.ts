/**
 * Base-spell inheritance.
 *
 * Many SRD spells say "This spell functions like X, except …" and omit every
 * stat-block field that is the same as X. This module finds the base spell and
 * fills in those missing fields. Fields the derived spell states always win.
 * No text is changed; missing fields are only added.
 */

import type { Spell } from './types';
import { SPELLS } from './spellData';

/** Stat fields copied straight across when the derived spell leaves them blank. */
const SIMPLE_FIELDS = ['components', 'castingTime', 'range', 'duration'] as const;
/** Target, Area, and Effect describe one thing: inherit them only as a group. */
const AIMING_FIELDS = ['target', 'area', 'effect'] as const;
/** Personal spells have no save or SR line, so they don't take the base spell's. */
const DEFENSE_FIELDS = ['savingThrow', 'spellResistance'] as const;
/** Component details, inherited only if the effective components call for them. */
const COMPONENT_DETAIL_FIELDS = [
  ['materialComponent', /\bM\b/],
  ['arcaneMaterialComponent', /\bM\b/],
  ['focus', /\bF\b/],
  ['arcaneFocus', /\bF\b/],
  ['xpCost', /\bXP\b/],
] as const;

export type InheritableField =
  | (typeof SIMPLE_FIELDS)[number]
  | (typeof AIMING_FIELDS)[number]
  | (typeof DEFENSE_FIELDS)[number]
  | (typeof COMPONENT_DETAIL_FIELDS)[number][0];

export interface EffectiveSpell {
  /** The spell with missing fields filled in from its base spell(s). */
  spell: Spell;
  /** For each inherited field, the spell its value came from. */
  inheritedFrom: Partial<Record<InheritableField, Spell>>;
  /** The spell this one says it functions like, if any. */
  base?: Spell;
}

const normalizeName = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[_*\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Every way the text might name a spell: "Cure Light Wounds, Mass" is also
 * written "mass cure light wounds".
 */
function nameAliases(name: string): string[] {
  const normalized = normalizeName(name);
  const aliases = [normalized];
  const comma = normalized.match(/^(.+?), (.+)$/);
  if (comma) aliases.push(`${comma[2]} ${comma[1]}`);
  return aliases;
}

let aliasIndex: [alias: string, spell: Spell][] | null = null;
const getAliasIndex = () => {
  if (!aliasIndex) {
    aliasIndex = SPELLS.flatMap(spell => nameAliases(spell.name).map(alias => [alias, spell] as [string, Spell]))
      // Longest first, so "summon monster ii" wins over "summon monster i".
      .sort((a, b) => b[0].length - a[0].length);
  }
  return aliasIndex;
};
const spellsById = () => new Map(SPELLS.map(spell => [spell.id, spell]));

const BASE_PHRASE = /\b(?:functions?|works?)\s+(?:just\s+)?(?:like|as|similarly\s+to)\s+(?:an?\s+|the\s+)?/gi;
const LEADING_AS = /^As\s+/;

/** The spell whose name starts this text, matched on whole words. */
function spellNamedAtStart(text: string, self: Spell): Spell | undefined {
  const normalized = normalizeName(text);
  for (const [alias, spell] of getAliasIndex()) {
    if (spell.id === self.id) continue;
    if (normalized.startsWith(alias) && !/[a-z0-9]/.test(normalized.charAt(alias.length))) {
      return spell;
    }
  }
  return undefined;
}

/** The spell that this one says it functions like, if any. */
export function findBaseSpell(spell: Spell, byId = spellsById()): Spell | undefined {
  if (spell.basedOn) return byId.get(spell.basedOn);

  const description = spell.description;
  const candidates: number[] = [];
  if (LEADING_AS.test(description)) candidates.push(description.match(LEADING_AS)![0].length);
  for (const match of description.matchAll(BASE_PHRASE)) {
    candidates.push(match.index! + match[0].length);
  }
  for (const start of candidates) {
    const base = spellNamedAtStart(description.slice(start, start + 80), spell);
    if (base) return base;
  }
  return undefined;
}

const isBlank = (value: string | undefined) => !value || !value.trim();
const isPersonal = (spell: Spell) => /^personal\b/i.test(spell.range?.trim() ?? '');

function computeEffective(
  spell: Spell,
  byId: Map<string, Spell>,
  cache: Map<string, EffectiveSpell>,
  visiting: Set<string>
): EffectiveSpell {
  const cached = cache.get(spell.id);
  if (cached) return cached;

  const base = visiting.has(spell.id) ? undefined : findBaseSpell(spell, byId);
  if (!base || visiting.has(base.id)) {
    const result = { spell, inheritedFrom: {} };
    cache.set(spell.id, result);
    return result;
  }

  visiting.add(spell.id);
  const parent = computeEffective(base, byId, cache, visiting);
  visiting.delete(spell.id);

  const merged: Spell = { ...spell };
  const inheritedFrom: EffectiveSpell['inheritedFrom'] = {};
  const take = (field: InheritableField) => {
    const value = parent.spell[field];
    if (value === undefined || isBlank(value)) return;
    merged[field] = value;
    inheritedFrom[field] = parent.inheritedFrom[field] ?? base;
  };

  for (const field of SIMPLE_FIELDS) {
    if (isBlank(spell[field])) take(field);
  }
  if (AIMING_FIELDS.every(field => isBlank(spell[field]))) {
    AIMING_FIELDS.forEach(take);
  }
  if (!isPersonal(merged) || isPersonal(parent.spell)) {
    for (const field of DEFENSE_FIELDS) {
      if (isBlank(spell[field])) take(field);
    }
  }
  for (const [field, needs] of COMPONENT_DETAIL_FIELDS) {
    if (isBlank(spell[field]) && needs.test(merged.components)) take(field);
  }

  const result = { spell: merged, inheritedFrom, base };
  cache.set(spell.id, result);
  return result;
}

let effectiveCache: Map<string, EffectiveSpell> | null = null;
let effectiveById: Map<string, Spell> | null = null;

/** The spell with stat-block gaps filled from the spell it functions like. */
export function getEffectiveSpell(spell: Spell): EffectiveSpell {
  effectiveCache ??= new Map();
  effectiveById ??= spellsById();
  // Spells not in the catalog (e.g. in tests) are resolved without caching.
  const cache = effectiveById.get(spell.id) === spell ? effectiveCache : new Map<string, EffectiveSpell>();
  return computeEffective(spell, effectiveById, cache, new Set());
}

/** Distinct spells that supplied inherited fields, nearest first. */
export function inheritanceSources(effective: EffectiveSpell): Spell[] {
  return [...new Set(Object.values(effective.inheritedFrom))];
}
