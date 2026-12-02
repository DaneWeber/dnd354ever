/**
 * Tests for importing BeefBrain character sheets (*.bnb.yaml)
 */

import { describe, it, expect } from 'vitest';
import { findSpell, importBeefBrain, spellNameKey, describeImport } from '../beefbrain';
import { renderSpellbookHtml } from '../standalone';
import { SPELLS } from '../spellData';

const WIZARD_SHEET = `---
character:
  description:
    name: Cade
  abilities:
    strength: [10, str: 0, {base: 12, racial: -2}]
    intelligence: [20, int: 5]
    wisdom: [13, wis: 1]
  skills:
    disable-device: [.nan, {int: 5, not-trained: .nan}]
  spells:
    caster-class: wizard
    caster-level: 12
    key-ability: intelligence
    spells-per-day:
      "0": 4
      "1": 6
    spells-prepared:
      "1":
        - Shield
    spellbook:
      "0":
        - Detect Magic
        - Open/Close
      "1":
        - Protection vs. Evil
        - Shield
      "2":
        - See Invisible
        - Deafness
      "5":
        - Bigby's Interposing Hand
        - Feeble Mind
      "6":
        - Greater Dispel
        - Spell Nobody Wrote
`;

const CLERIC_SHEET = `---
character:
  description:
    name: Phileum Collins
  abilities:
    wisdom: [18, wis: 4]
  spells:
    cleric:
      caster-level: 12
      key-ability: wisdom
      domains: [Good, Trickery]
      spells-per-day: {"0": 6, "1": 7+1D, "2": 6+1D}
      spells-prepared:
        "0": [Detect Magic, Detect Magic, Guidance]
        "1": [Bless, "Blessed Aim [used]", "Blessed Aim [domain]"]
        "2": [Aid, Mass Resist Energy]
        "5": [Command Greater]
    special-spells:
      - spell: Vision of Heaven
        level: 1
`;

const idOf = (name: string) => SPELLS.find(spell => spell.name === name)!.id;

describe('spellNameKey', () => {
  it.each([
    ['Dispel Magic, Greater', 'Greater Dispel Magic'],
    ['Command, Greater', 'Command Greater'],
    ['Protection From Evil', 'Protection vs. Evil'],
    ['Magic Circle Against Evil', 'Magic Circle vs. Evil'],
    ['Nondetection', 'Non-detection'],
    ['Summon Nature’s Ally I', "Summon Nature's Ally I"],
    ['Blessed Aim', 'Blessed Aim [used]'],
  ])('treats "%s" and "%s" as the same spell', (a, b) => {
    expect(spellNameKey(a)).toBe(spellNameKey(b));
  });
});

describe('findSpell', () => {
  it('finds spells by their usual names', () => {
    expect(findSpell('Feeble Mind', 'Wizard', SPELLS)).toEqual({
      spell: SPELLS.find(s => s.name === 'Feeblemind'),
      exact: true,
    });
    expect(findSpell("Bigby's Interposing Hand", 'Wizard', SPELLS)?.spell.name).toBe('Interposing Hand');
    expect(findSpell('Deafness', 'Wizard', SPELLS)?.spell.name).toBe('Blindness/Deafness');
  });

  it('marks abbreviations and misspellings as guesses', () => {
    expect(findSpell('Greater Dispel', 'Wizard', SPELLS)).toMatchObject({
      spell: { name: 'Dispel Magic, Greater' },
      exact: false,
    });
    expect(findSpell('See Invisible', 'Wizard', SPELLS)).toMatchObject({
      spell: { name: 'See Invisibility' },
      exact: false,
    });
  });

  it('prefers the spell on the class list', () => {
    // "Deafness" is part of both Blindness/Deafness (wizard) and Remove Blindness/Deafness (cleric).
    expect(findSpell('Remove Deafness', 'Cleric', SPELLS)?.spell.name).toBe('Remove Blindness/Deafness');
  });

  it('does not guess when nothing is close', () => {
    expect(findSpell('Spell Nobody Wrote', 'Wizard', SPELLS)).toBeUndefined();
  });
});

describe('importBeefBrain', () => {
  it('makes a wizard spellbook from the spellbook list', () => {
    const result = importBeefBrain(WIZARD_SHEET, SPELLS);

    expect(result.characterName).toBe('Cade');
    expect(result.spellbooks).toHaveLength(1);
    const [book] = result.spellbooks;
    expect(book).toMatchObject({
      name: 'Cade (Wizard)',
      characterClass: 'Wizard',
      casterLevel: 12,
      castingAbilityModifier: 5,
      spellSlots: { 0: 4, 1: 6 },
    });
    expect(book.selectedSpells).toEqual(
      expect.arrayContaining([
        idOf('Detect Magic'),
        idOf('Open/Close'),
        idOf('Protection From Evil'),
        idOf('Shield'),
        idOf('See Invisibility'),
        idOf('Blindness/Deafness'),
        idOf('Interposing Hand'),
        idOf('Feeblemind'),
        idOf('Dispel Magic, Greater'),
      ])
    );
    expect(book.selectedSpells).toHaveLength(9);
    expect(result.unmatched).toEqual([
      { spellbookName: 'Cade (Wizard)', names: ['Spell Nobody Wrote'] },
    ]);
    expect(result.guessed.map(g => g.name)).toEqual(['See Invisible', 'Greater Dispel']);
  });

  it('makes a cleric spellbook from prepared spells, once each, with domain slots counted', () => {
    const result = importBeefBrain(CLERIC_SHEET, SPELLS);
    const [book] = result.spellbooks;

    expect(book).toMatchObject({
      name: 'Phileum Collins (Cleric)',
      characterClass: 'Cleric',
      castingAbilityModifier: 4,
      spellSlots: { 0: 6, 1: 8, 2: 7 },
    });
    expect(new Set(book.selectedSpells)).toEqual(
      new Set(
        ['Detect Magic', 'Guidance', 'Bless', 'Blessed Aim', 'Aid', 'Resist Energy, Mass', 'Command, Greater']
          .map(idOf)
      )
    );
    expect(result.unmatched).toEqual([]);
  });

  it('works out the ability modifier from the score', () => {
    const sheet = WIZARD_SHEET.replace('intelligence: [20, int: 5]', 'intelligence: [9, int: -1]');
    expect(importBeefBrain(sheet, SPELLS).spellbooks[0].castingAbilityModifier).toBe(-1);
  });

  it('rejects files that are not character sheets', () => {
    expect(() => importBeefBrain('just: text', SPELLS)).toThrow(/no "character" section/);
    expect(() => importBeefBrain('character:\n  description:\n    name: Grog\n', SPELLS)).toThrow(
      /Grog has no spells/
    );
  });

  it('describes what it did', () => {
    const report = describeImport(importBeefBrain(WIZARD_SHEET, SPELLS));
    expect(report).toContain('Created "Cade (Wizard)" with 9 spells.');
    expect(report).toContain('See Invisible → See Invisibility');
    expect(report).toContain('Spell Nobody Wrote');
  });
});

describe('renderSpellbookHtml', () => {
  it('renders a complete page with the spells, calculations, and tracker', () => {
    const [book] = importBeefBrain(WIZARD_SHEET, SPELLS).spellbooks;
    const html = renderSpellbookHtml(book);

    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<title>Cade (Wizard) Spellbook</title>');
    expect(html.match(/class="spell-card"/g)).toHaveLength(9);
    expect(html.match(/class="summary-spell-row"/g)).toHaveLength(9);
    expect(html).toContain('caster level 12');
    expect(html).toContain('Slots: 6');
    // The app's CSS is inlined here too, but Vitest loads CSS files as empty text.
    expect(html).toContain('<style>');
  });

  it('can leave out the tracker', () => {
    const [book] = importBeefBrain(WIZARD_SHEET, SPELLS).spellbooks;
    expect(renderSpellbookHtml(book, { tracker: false })).not.toContain('summary-spell-row');
  });
});
