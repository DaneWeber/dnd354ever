import type { Spell, GlossaryMode, PrintOptions } from './types';
import { GLOSSARY, GLOSSARY_EXCLUDED_SPELLS, type GlossaryEntry } from './glossary';

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  glossary: 'inline',
};

export const resolvePrintOptions = (options?: Partial<PrintOptions>): PrintOptions => ({
  ...DEFAULT_PRINT_OPTIONS,
  ...options,
});

export const GLOSSARY_MODE_LABELS: Record<GlossaryMode, string> = {
  inline: 'Under each spell',
  appendix: 'Glossary at end',
  off: 'Off',
};

/**
 * Remove Markdown emphasis and escapes so word boundaries work:
 * "_confused,_" would otherwise hide "confused" behind word characters.
 */
const toPlainText = (markdown: string): string =>
  markdown.replace(/[_*\\]/g, ' ');

/** Glossary entries referenced by a spell's description, in glossary order. */
export function findGlossaryEntries(spell: Spell): GlossaryEntry[] {
  if (GLOSSARY_EXCLUDED_SPELLS.has(spell.id)) return [];
  const text = toPlainText(spell.description);
  return GLOSSARY.filter(
    entry =>
      !entry.excludeSpells?.includes(spell.id) &&
      entry.patterns.some(pattern => pattern.test(text))
  );
}

/**
 * Every glossary entry referenced by any of the given spells, alphabetized,
 * with the names of the spells that reference it.
 */
export function collectGlossary(
  spells: Spell[]
): { entry: GlossaryEntry; spellNames: string[] }[] {
  const byId = new Map<string, { entry: GlossaryEntry; spellNames: string[] }>();
  for (const spell of spells) {
    for (const entry of findGlossaryEntries(spell)) {
      const existing = byId.get(entry.id);
      if (existing) {
        existing.spellNames.push(spell.name);
      } else {
        byId.set(entry.id, { entry, spellNames: [spell.name] });
      }
    }
  }
  return [...byId.values()].sort((a, b) => a.entry.term.localeCompare(b.entry.term));
}
