import type { Spell } from './types';

/** What a class calls its 0-level spells. */
export const levelName = (level: number, characterClass: string | null | undefined) =>
  level === 0
    ? characterClass === 'Cleric' || characterClass === 'Druid' ? 'Orisons' : 'Cantrips'
    : `Level ${level}`;

/** Spells on the class's list, grouped by level in level order, alphabetical within a level. */
export function groupSpellsByLevel(spells: Spell[], characterClass: string): [number, Spell[]][] {
  const grouped = new Map<number, Spell[]>();
  for (const spell of spells) {
    const level = spell.level[characterClass];
    if (level === undefined) continue;
    if (!grouped.has(level)) grouped.set(level, []);
    grouped.get(level)!.push(spell);
  }
  for (const group of grouped.values()) group.sort((a, b) => a.name.localeCompare(b.name));
  return [...grouped.entries()].sort((a, b) => a[0] - b[0]);
}

/** By level for the class (spells off its list last), then by name. */
export const sortSpells = (
  spells: Spell[],
  order: 'level' | 'alphabetical',
  characterClass: string | null | undefined
) =>
  [...spells].sort((a, b) => {
    if (order === 'level' && characterClass) {
      const byLevel = (a.level[characterClass] ?? 99) - (b.level[characterClass] ?? 99);
      if (byLevel !== 0) return byLevel;
    }
    return a.name.localeCompare(b.name);
  });
