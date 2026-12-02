import type { GlossaryMode, Spell } from './types';
import { collectGlossary, findGlossaryEntries } from './references';

/** One spell as Markdown, with its glossary content per the chosen mode. */
export function spellToMarkdown(spell: Spell, heading: string, glossaryMode: GlossaryMode): string {
  let markdown = `${heading} ${spell.name}\n\n`;

  // School and descriptors
  let schoolLine = `- **School:** ${spell.school}`;
  if (spell.subschool) schoolLine += ` (${spell.subschool})`;
  if (spell.descriptor) schoolLine += ` [${spell.descriptor}]`;
  markdown += `${schoolLine}\n`;

  // Level info
  const levelEntries = Object.entries(spell.level)
    .map(([cls, lvl]) => `${cls} ${lvl}`)
    .join(', ');
  markdown += `- **Level:** ${levelEntries}\n`;

  // Source
  if (spell.source) {
    markdown += `- **Source:** ${spell.source}\n`;
  }

  // Components and casting details
  markdown += `- **Components:** ${spell.components}\n`;
  markdown += `- **Casting Time:** ${spell.castingTime}\n`;
  markdown += `- **Range:** ${spell.range}\n`;

  if (spell.target) markdown += `- **Target:** ${spell.target}\n`;
  if (spell.area) markdown += `- **Area:** ${spell.area}\n`;
  if (spell.effect) markdown += `- **Effect:** ${spell.effect}\n`;

  markdown += `- **Duration:** ${spell.duration}\n`;
  if (spell.savingThrow && spell.savingThrow.trim()) markdown += `- **Saving Throw:** ${spell.savingThrow}\n`;
  if (spell.spellResistance && spell.spellResistance.trim()) markdown += `- **Spell Resistance:** ${spell.spellResistance}\n`;

  markdown += `\n`;

  // Description
  markdown += `${spell.description}\n\n`;

  // Additional components
  if (spell.materialComponent) {
    markdown += `- **Material Component:** ${spell.materialComponent}\n`;
  }
  if (spell.focus) {
    markdown += `- **Focus:** ${spell.focus}\n`;
  }
  if (spell.arcaneFocus) {
    markdown += `- **Arcane Focus:** ${spell.arcaneFocus}\n`;
  }
  if (spell.arcaneMaterialComponent) {
    markdown += `- **Arcane Material Component:** ${spell.arcaneMaterialComponent}\n`;
  }
  if (spell.xpCost) {
    markdown += `- **XP Cost:** ${spell.xpCost}\n`;
  }
  if (spell.materialComponent || spell.focus || spell.arcaneFocus || spell.arcaneMaterialComponent || spell.xpCost) {
    markdown += `\n`;
  }

  // Referenced rules
  const entries = glossaryMode === 'off' ? [] : findGlossaryEntries(spell);
  if (entries.length > 0) {
    if (glossaryMode === 'appendix') {
      markdown += `*See glossary: ${entries.map(entry => entry.term).join(', ')}*\n\n`;
    } else {
      entries.forEach(entry => {
        markdown += `> **${entry.term}:** ${entry.text.replace(/\n\n/g, '\n>\n> ')}\n\n`;
      });
    }
  }

  if (spell.homebrew) {
    markdown += `*This is a homebrew spell.*\n\n`;
  }

  markdown += `---\n\n`;
  return markdown;
}

/** The deduplicated glossary for a set of spells, as a Markdown section. */
export function glossaryAppendixToMarkdown(spells: Spell[]): string {
  const glossary = collectGlossary(spells);
  if (glossary.length === 0) return '';

  let markdown = `## Glossary\n\n`;
  glossary.forEach(({ entry, spellNames }) => {
    markdown += `**${entry.term}:** ${entry.text}\n\n`;
    markdown += `*Used by: ${spellNames.join(', ')}*\n\n`;
  });
  return markdown;
}
