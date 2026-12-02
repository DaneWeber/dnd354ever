/**
 * Import BeefBrain character sheets (*.bnb.yaml) as spellbooks.
 *
 * BeefBrain keeps a character's spells under `character.spells`, in one of two
 * shapes:
 *
 *   spells:                          spells:
 *     caster-class: wizard             cleric:
 *     caster-level: 12                   caster-level: 12
 *     key-ability: intelligence          key-ability: wisdom
 *     spells-per-day: {"0": 4, …}        spells-per-day: {"1": 7+1D, …}
 *     spellbook: {"0": [Daze, …]}        spells-prepared: {"1": [Bless, …]}
 *
 * Each casting class becomes one spellbook. Its spells come from the first
 * list present: `spellbook` (wizards), `spells-known` (sorcerers, bards), then
 * `spells-prepared` (clerics, druids, who have no list of their own).
 */

import yaml from 'js-yaml';
import type { CharacterClass, SavedSpellbook, Spell } from './types';
import { ALL_CLASSES } from './types';

export interface BeefBrainImport {
  /** Character name from `character.description.name`. */
  characterName: string;
  spellbooks: SavedSpellbook[];
  /** Spell names in the sheet that matched no spell in the app, per spellbook. */
  unmatched: { spellbookName: string; names: string[] }[];
  /** Names that were abbreviated or misspelled, and the spell taken for each. */
  guessed: { spellbookName: string; name: string; spellName: string }[];
}

const SPELL_LISTS = ['spellbook', 'spells-known', 'spells-prepared'] as const;

const DEFAULT_KEY_ABILITY: Record<CharacterClass, string> = {
  Bard: 'charisma',
  Cleric: 'wisdom',
  Druid: 'wisdom',
  Paladin: 'wisdom',
  Ranger: 'wisdom',
  Sorcerer: 'charisma',
  Wizard: 'intelligence',
};

type YamlMap = Record<string, unknown>;

const isMap = (value: unknown): value is YamlMap =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toClass = (name: unknown): CharacterClass | undefined =>
  typeof name === 'string'
    ? ALL_CLASSES.find(c => c.toLowerCase() === name.trim().toLowerCase())
    : undefined;

/**
 * A comparable form of a spell name, so the names people write match the
 * names in the spell data:
 *
 *   "Dispel Magic, Greater" / "Greater Dispel Magic"  → greaterdispelmagic
 *   "Command Greater"                                 → greatercommand
 *   "Protection vs. Evil" / "Protection From Evil"    → protectionvsevil
 *   "Magic Circle Against Evil"                       → magiccirclevsevil
 *   "Non-detection" / "Nondetection"                  → nondetection
 *   "Blessed Aim [used]"                              → blessedaim
 */
export function spellNameKey(name: string): string {
  let s = name
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[’‘`]/g, "'")
    .toLowerCase()
    .trim();
  s = s.replace(/\b(vs\.?|versus|against|from)(?=\s)/g, 'vs');
  const suffix = s.match(/^(.*?),\s*([a-z]+)$/) ?? s.match(/^(.*?)\s+(greater|lesser|mass)$/);
  if (suffix) s = `${suffix[2]} ${suffix[1]}`;
  return s.replace(/[^a-z0-9]/g, '');
}

/**
 * Every key a spell answers to. "Blindness/Deafness" also answers to
 * "Blindness" and "Deafness", and "Remove Blindness/Deafness" to
 * "Remove Blindness" and "Remove Deafness".
 */
function spellKeys(spell: Spell): string[] {
  const keys = [spellNameKey(spell.name)];
  const alternatives = spell.name.match(/(\S+)\/(\S+)/);
  if (alternatives) {
    for (const choice of [alternatives[1], alternatives[2]]) {
      keys.push(spellNameKey(spell.name.replace(alternatives[0], choice)));
    }
  }
  return keys;
}

const commonPrefixLength = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

export interface SpellMatch {
  spell: Spell;
  /** False when the name was abbreviated or misspelled, so the match is a guess worth checking. */
  exact: boolean;
}

/**
 * Find the spell a character sheet means. Spells on the class's list win over
 * others. In order:
 *
 * 1. The same name, allowing for the differences `spellNameKey` ignores.
 * 2. An abbreviation that starts exactly one spell's name: "Greater Dispel",
 *    "Righteous Wrath".
 * 3. A close spelling: the one spell that shares the longest start with the
 *    name, if that start is at least 80% of the name ("See Invisible" → "See Invisibility").
 *
 * Each step is tried again without a wizard's name in front ("Bigby's
 * Interposing Hand" → "Interposing Hand").
 */
export function findSpell(
  name: string,
  characterClass: CharacterClass,
  spells: Spell[]
): SpellMatch | undefined {
  const onList = spells.filter(spell => characterClass in spell.level);
  const pools = [onList, spells].map(pool =>
    pool.map(spell => ({ spell, keys: spellKeys(spell) }))
  );
  const keys = [name, name.replace(/^\s*[A-Z][a-z]+'s\s+/, '')]
    .map(spellNameKey)
    .filter(key => key.length > 0);

  const unique = (found: Spell[]) => (new Set(found).size === 1 ? found[0] : undefined);

  for (const key of keys) {
    for (const pool of pools) {
      const exact = unique(pool.filter(e => e.keys.includes(key)).map(e => e.spell));
      if (exact) return { spell: exact, exact: true };
    }
  }
  for (const key of keys) {
    for (const pool of pools) {
      const found = unique(pool.filter(e => e.keys.some(k => k.startsWith(key))).map(e => e.spell));
      if (found) return { spell: found, exact: false };
    }
  }
  for (const key of keys) {
    for (const pool of pools) {
      let best = 0;
      let bestSpells: Spell[] = [];
      for (const { spell, keys: spellKeyList } of pool) {
        const shared = Math.max(...spellKeyList.map(k => commonPrefixLength(k, key)));
        if (shared > best) {
          best = shared;
          bestSpells = [spell];
        } else if (shared === best) {
          bestSpells.push(spell);
        }
      }
      const found = unique(bestSpells);
      if (found && best >= 6 && best >= key.length * 0.8) return { spell: found, exact: false };
    }
  }
  return undefined;
}

/** "7+1D" (seven plus one domain slot) → 8. */
const countSlots = (value: unknown): number | undefined => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return undefined;
  const numbers = value.match(/\d+/g);
  return numbers ? numbers.reduce((sum, n) => sum + parseInt(n, 10), 0) : undefined;
};

/** BeefBrain abilities are `[score, abbr: modifier, …]`; the modifier follows from the score. */
const abilityModifier = (abilities: unknown, ability: string): number | undefined => {
  if (!isMap(abilities)) return undefined;
  const entry = abilities[ability.toLowerCase()];
  const score = Array.isArray(entry) ? entry[0] : entry;
  return typeof score === 'number' && Number.isFinite(score)
    ? Math.floor((score - 10) / 2)
    : undefined;
};

/** One `{class, settings}` pair for each casting class in `character.spells`. */
function casterSections(spells: YamlMap): { characterClass: CharacterClass; settings: YamlMap }[] {
  const single = toClass(spells['caster-class']);
  if (single) return [{ characterClass: single, settings: spells }];

  return Object.entries(spells).flatMap(([key, settings]) => {
    const characterClass = toClass(key);
    return characterClass && isMap(settings) ? [{ characterClass, settings }] : [];
  });
}

const newId = () => `sb-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

/** Turn the text of a .bnb.yaml file into spellbooks. Throws if it is not one. */
export function importBeefBrain(text: string, allSpells: Spell[]): BeefBrainImport {
  const doc = yaml.load(text);
  const character = isMap(doc) && isMap(doc.character) ? doc.character : undefined;
  if (!character) {
    throw new Error('Not a BeefBrain character sheet: there is no "character" section.');
  }
  const characterName =
    isMap(character.description) && typeof character.description.name === 'string'
      ? character.description.name
      : 'Character';
  const sections = isMap(character.spells) ? casterSections(character.spells) : [];
  if (sections.length === 0) {
    throw new Error(`${characterName} has no spells for ${ALL_CLASSES.join(', ')}.`);
  }

  const now = new Date().toISOString();
  const result: BeefBrainImport = { characterName, spellbooks: [], unmatched: [], guessed: [] };

  for (const { characterClass, settings } of sections) {
    const name = `${characterName} (${characterClass})`;
    const listKey = SPELL_LISTS.find(key => isMap(settings[key]));
    const byLevel = listKey ? (settings[listKey] as YamlMap) : {};

    const selected = new Set<string>();
    const unmatched: string[] = [];
    for (const names of Object.values(byLevel)) {
      if (!Array.isArray(names)) continue;
      for (const spellName of names) {
        if (typeof spellName !== 'string') continue;
        const match = findSpell(spellName, characterClass, allSpells);
        if (!match) {
          if (!unmatched.includes(spellName)) unmatched.push(spellName);
          continue;
        }
        if (!match.exact && !selected.has(match.spell.id)) {
          result.guessed.push({ spellbookName: name, name: spellName, spellName: match.spell.name });
        }
        selected.add(match.spell.id);
      }
    }

    const spellSlots: Record<number, number> = {};
    if (isMap(settings['spells-per-day'])) {
      for (const [level, count] of Object.entries(settings['spells-per-day'])) {
        const slots = countSlots(count);
        if (slots !== undefined && /^\d+$/.test(level)) spellSlots[Number(level)] = slots;
      }
    }

    const casterLevel = settings['caster-level'];
    const keyAbility =
      typeof settings['key-ability'] === 'string'
        ? settings['key-ability']
        : DEFAULT_KEY_ABILITY[characterClass];

    result.spellbooks.push({
      id: newId(),
      name,
      characterClass,
      selectedSpells: [...selected],
      spellSlots,
      casterLevel: typeof casterLevel === 'number' ? casterLevel : undefined,
      castingAbilityModifier: abilityModifier(character.abilities, keyAbility),
      createdAt: now,
      updatedAt: now,
    });
    if (unmatched.length > 0) result.unmatched.push({ spellbookName: name, names: unmatched });
  }

  return result;
}

/** A file name that looks like a BeefBrain sheet or any YAML file. */
export const isYamlFileName = (fileName: string) => /\.ya?ml$/i.test(fileName);

/** A short report of what an import did, naming any spell that needs checking. */
export function describeImport(result: BeefBrainImport): string {
  const lines = result.spellbooks.map(
    sb => `Created "${sb.name}" with ${sb.selectedSpells.length} spells.`
  );
  if (result.guessed.length > 0) {
    lines.push('', 'Check these spells, matched from a different name:');
    for (const g of result.guessed) lines.push(`  ${g.name} → ${g.spellName}`);
  }
  for (const { spellbookName, names } of result.unmatched) {
    lines.push('', `Not found, so left out of "${spellbookName}":`, `  ${names.join(', ')}`);
  }
  return lines.join('\n');
}
