/**
 * Tests for the rules glossary: detecting conditions that spells reference.
 */

import { describe, it, expect } from 'vitest';
import { SPELLS } from '../spellData';
import { GLOSSARY } from '../glossary';
import { collectGlossary, findGlossaryEntries, resolvePrintOptions } from '../references';
import { glossaryAppendixToMarkdown, spellToMarkdown } from '../spellMarkdown';
import type { Spell } from '../types';

const spell = (id: string): Spell => {
  const found = SPELLS.find(s => s.id === id);
  if (!found) throw new Error(`No spell with id ${id}`);
  return found;
};

const terms = (s: Spell) => findGlossaryEntries(s).map(entry => entry.term);

const fakeSpell = (description: string, id = 'fake'): Spell => ({
  id,
  name: 'Fake',
  school: 'Evocation',
  level: { Wizard: 1 },
  components: 'V',
  castingTime: '1 standard action',
  range: 'Close',
  duration: 'Instantaneous',
  savingThrow: 'None',
  spellResistance: 'No',
  description,
});

describe('findGlossaryEntries', () => {
  it('finds Nauseated in Stinking Cloud', () => {
    expect(terms(spell('stinking-cloud'))).toContain('Nauseated');
  });

  it('finds Fascinated in Rainbow Pattern and Hypnotism (inflected forms)', () => {
    expect(terms(spell('rainbow-pattern'))).toContain('Fascinated');
    expect(terms(spell('hypnotism'))).toContain('Fascinated');
  });

  it('matches words wrapped in Markdown emphasis', () => {
    expect(terms(fakeSpell('The subject becomes _confused,_ as the spell.'))).toEqual(['Confused']);
  });

  it('does not match words that merely contain a term', () => {
    expect(terms(fakeSpell('Grants blindsight and a stunningly bright light.'))).toEqual([]);
  });

  it('ignores invisible objects but catches invisible creatures', () => {
    expect(terms(fakeSpell('An invisible wall of force springs into being.'))).toEqual([]);
    expect(terms(fakeSpell('The subject becomes invisible.'))).toEqual(['Invisible']);
  });

  it('skips spells that define the condition themselves', () => {
    expect(terms(spell('confusion'))).not.toContain('Confused');
  });

  it('skips spells that only list conditions they cure', () => {
    expect(terms(spell('heal'))).toEqual([]);
  });

  it('returns nothing for a spell with no references', () => {
    expect(terms(fakeSpell('You deal 1d6 points of fire damage.'))).toEqual([]);
  });

  it('has unique glossary ids', () => {
    const ids = GLOSSARY.map(entry => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('collectGlossary', () => {
  it('deduplicates, alphabetizes, and records which spells use each term', () => {
    const result = collectGlossary([
      fakeSpell('Creatures are stunned.', 'a'),
      { ...fakeSpell('Creatures are nauseated and stunned.', 'b'), name: 'Other' },
    ]);
    expect(result.map(r => r.entry.term)).toEqual(['Nauseated', 'Stunned']);
    expect(result[1].spellNames).toEqual(['Fake', 'Other']);
  });
});

describe('resolvePrintOptions', () => {
  it('defaults to inline definitions for spellbooks saved before the option existed', () => {
    expect(resolvePrintOptions(undefined).glossary).toBe('inline');
    expect(resolvePrintOptions({ glossary: 'off' }).glossary).toBe('off');
  });
});

describe('Markdown export', () => {
  const cloud = spell('stinking-cloud');

  it('includes definitions inline', () => {
    expect(spellToMarkdown(cloud, '##', { glossaryMode: 'inline' })).toContain('> **Nauseated:** Experiencing stomach distress.');
  });

  it('includes only a pointer in appendix mode, and the appendix has the definition', () => {
    const md = spellToMarkdown(cloud, '##', { glossaryMode: 'appendix' });
    expect(md).toContain('*See glossary: Nauseated*');
    expect(md).not.toContain('Experiencing stomach distress');
    expect(glossaryAppendixToMarkdown([cloud])).toContain('**Nauseated:** Experiencing stomach distress.');
  });

  it('includes nothing when off', () => {
    expect(spellToMarkdown(cloud, '##', { glossaryMode: 'off' })).not.toContain('Nauseated');
  });
});
