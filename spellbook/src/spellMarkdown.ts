import type { GlossaryMode, Spell } from './types';
import { collectGlossary, findGlossaryEntries } from './references';
import { getEffectiveSpell, inheritanceSources, type InheritableField } from './inheritance';
import { annotateDescription, annotateStat, casterContextFor, type CasterStats } from './casterMath';

export interface SpellMarkdownOptions {
  glossaryMode: GlossaryMode;
  caster?: CasterStats;
}

/**
 * One spell as Markdown: stat-block gaps filled from its base spell (marked †),
 * calculated values for the caster, and glossary content per the chosen mode.
 */
export function spellToMarkdown(
  original: Spell,
  heading: string,
  { glossaryMode, caster = {} }: SpellMarkdownOptions
): string {
  const effective = getEffectiveSpell(original);
  const spell = effective.spell;
  const ctx = casterContextFor(spell, caster);
  const mark = (field: InheritableField) => (effective.inheritedFrom[field] ? ' †' : '');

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
  markdown += `- **Components:** ${spell.components}${mark('components')}\n`;
  markdown += `- **Casting Time:** ${spell.castingTime}${mark('castingTime')}\n`;
  markdown += `- **Range:** ${annotateStat('range', spell.range, ctx)}${mark('range')}\n`;

  if (spell.target) markdown += `- **Target:** ${annotateStat('target', spell.target, ctx)}${mark('target')}\n`;
  if (spell.area) markdown += `- **Area:** ${annotateStat('area', spell.area, ctx)}${mark('area')}\n`;
  if (spell.effect) markdown += `- **Effect:** ${annotateStat('effect', spell.effect, ctx)}${mark('effect')}\n`;

  markdown += `- **Duration:** ${annotateStat('duration', spell.duration, ctx)}${mark('duration')}\n`;
  if (spell.savingThrow && spell.savingThrow.trim()) markdown += `- **Saving Throw:** ${annotateStat('savingThrow', spell.savingThrow, ctx)}${mark('savingThrow')}\n`;
  if (spell.spellResistance && spell.spellResistance.trim()) markdown += `- **Spell Resistance:** ${spell.spellResistance}${mark('spellResistance')}\n`;

  const sources = inheritanceSources(effective);
  if (sources.length > 0) {
    markdown += `- † From ${sources.map(source => source.name).join(' and ')}\n`;
  }

  markdown += `\n`;

  // Description
  markdown += `${annotateDescription(spell.description, ctx)}\n\n`;

  // Additional components
  if (spell.materialComponent) {
    markdown += `- **Material Component:** ${spell.materialComponent}${mark('materialComponent')}\n`;
  }
  if (spell.focus) {
    markdown += `- **Focus:** ${spell.focus}${mark('focus')}\n`;
  }
  if (spell.arcaneFocus) {
    markdown += `- **Arcane Focus:** ${spell.arcaneFocus}${mark('arcaneFocus')}\n`;
  }
  if (spell.arcaneMaterialComponent) {
    markdown += `- **Arcane Material Component:** ${spell.arcaneMaterialComponent}${mark('arcaneMaterialComponent')}\n`;
  }
  if (spell.xpCost) {
    markdown += `- **XP Cost:** ${spell.xpCost}${mark('xpCost')}\n`;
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
