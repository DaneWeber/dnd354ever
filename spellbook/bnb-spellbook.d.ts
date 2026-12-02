/**
 * Types for the library this package exports (dist-cli/index.mjs, built from
 * src/standalone.tsx). Keep in step with src/standalone.tsx, src/beefbrain.ts,
 * and src/types.ts; src/test/library.test.ts checks the names exported.
 */

export type CharacterClass =
  | 'Bard' | 'Cleric' | 'Druid' | 'Paladin' | 'Ranger' | 'Sorcerer' | 'Wizard';

export interface Spell {
  id: string;
  name: string;
  school: string;
  level: { [className: string]: number };
  [field: string]: unknown;
}

export interface SavedSpellbook {
  id: string;
  name: string;
  characterClass: CharacterClass | null;
  selectedSpells: string[];
  spellSlots?: { [level: number]: number };
  printOptions?: { glossary?: 'inline' | 'appendix' | 'off' };
  casterLevel?: number;
  castingAbilityModifier?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ImportReport {
  /** Names that were abbreviated or misspelled, and the spell taken for each. */
  guessed: { spellbookName: string; name: string; spellName: string }[];
  /** Spell names that matched no spell, and so were left out. */
  unmatched: { spellbookName: string; names: string[] }[];
}

export interface BeefBrainImport extends ImportReport {
  characterName: string;
  spellbooks: SavedSpellbook[];
}

export interface StandaloneOptions {
  /** Print the preparation and casting tracker after the spells. Default true. */
  tracker?: boolean;
}

/** Every spell the spellbook app knows: SRD and homebrew. */
export const SPELLS: Spell[];

/**
 * Every spellbook for a BeefBrain character sheet, as self-contained HTML
 * pages, from the text of its .bnb.yaml file. Throws if the text is not a
 * character sheet with spells.
 */
export function renderBeefBrainSheet(
  yamlText: string,
  options?: StandaloneOptions
): {
  characterName: string;
  spellbooks: { name: string; characterClass: CharacterClass; html: string }[];
  report: ImportReport;
};

/** Spellbooks (one per casting class) from the text of a .bnb.yaml file. */
export function importBeefBrain(yamlText: string, allSpells: Spell[]): BeefBrainImport;

/** A short report of what an import did, naming any spell that needs checking. */
export function describeImport(result: BeefBrainImport): string;

/** One spellbook as a self-contained, printable HTML page. */
export function renderSpellbookHtml(spellbook: SavedSpellbook, options?: StandaloneOptions): string;
