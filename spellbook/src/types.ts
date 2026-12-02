export interface Spell {
  id: string;
  name: string;
  school: string;
  subschool?: string;
  descriptor?: string;
  level: SpellLevel;
  components: string;
  castingTime: string;
  range: string;
  target?: string;
  area?: string;
  effect?: string;
  duration: string;
  savingThrow: string;
  spellResistance: string;
  description: string;
  materialComponent?: string;
  focus?: string;
  arcaneFocus?: string;
  arcaneMaterialComponent?: string;
  xpCost?: string;
  homebrew?: boolean;
  source?: string;
  /**
   * Id of the spell this one "functions like". Normally detected from the
   * description; set it to override detection or fill a miss.
   */
  basedOn?: string;
}

export interface SpellLevel {
  [className: string]: number;
}

export type CharacterClass =
  | "Bard"
  | "Cleric"
  | "Druid"
  | "Paladin"
  | "Ranger"
  | "Sorcerer"
  | "Wizard";

export const ALL_CLASSES: CharacterClass[] = [
  "Bard",
  "Cleric",
  "Druid",
  "Paladin",
  "Ranger",
  "Sorcerer",
  "Wizard",
];

export interface SavedSpellbook {
  id: string;
  name: string;
  characterClass: CharacterClass | null;
  selectedSpells: string[];
  spellSlots?: { [level: number]: number };
  printOptions?: Partial<PrintOptions>;
  /** Used to pre-calculate ranges, durations, and save DCs. */
  casterLevel?: number;
  /** Modifier of the casting ability (INT, WIS, CHA), e.g. 4 for INT 18. */
  castingAbilityModifier?: number;
  createdAt: string;
  updatedAt: string;
}

/** Where rules-glossary definitions (conditions, etc.) appear in the printout. */
export type GlossaryMode = "inline" | "appendix" | "off";

export interface PrintOptions {
  glossary: GlossaryMode;
}
