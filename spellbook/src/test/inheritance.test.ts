/**
 * Tests for filling stat-block gaps from the spell a spell "functions like".
 */

import { describe, it, expect } from 'vitest';
import { SPELLS } from '../spellData';
import { findBaseSpell, getEffectiveSpell, inheritanceSources } from '../inheritance';
import { spellToMarkdown } from '../spellMarkdown';
import type { Spell } from '../types';

const spell = (id: string): Spell => {
  const found = SPELLS.find(s => s.id === id);
  if (!found) throw new Error(`No spell with id ${id}`);
  return found;
};

describe('findBaseSpell', () => {
  it.each([
    ['summon-monster-ii', 'summon-monster-i'],
    // "Mass X" written for the spell named "X, Mass"
    ['hold-person-mass', 'hold-person'],
    // "functions like a _fly_ spell"
    ['overland-flight', 'fly'],
    // "functions similarly to _lesser geas_"
    ['geas-quest', 'geas-lesser'],
    // Base named without italics
    ['create-greater-undead', 'create-undead'],
  ])('%s is based on %s', (id, baseId) => {
    expect(findBaseSpell(spell(id))?.id).toBe(baseId);
  });

  it('prefers the longest matching name', () => {
    // "summon monster i," must not resolve to a longer name it is a prefix of, or vice versa
    expect(findBaseSpell(spell('summon-monster-ix'))?.id).toBe('summon-monster-i');
  });

  it('returns nothing for a standalone spell', () => {
    expect(findBaseSpell(spell('fireball'))).toBeUndefined();
  });

  it('honors an explicit basedOn', () => {
    expect(findBaseSpell({ ...spell('fireball'), basedOn: 'lightning-bolt' })?.id).toBe('lightning-bolt');
  });
});

describe('getEffectiveSpell', () => {
  it('fills Summon Monster II from Summon Monster I and keeps its own effect', () => {
    const { spell: sm2, inheritedFrom } = getEffectiveSpell(spell('summon-monster-ii'));
    const sm1 = spell('summon-monster-i');
    expect(sm2.components).toBe(sm1.components);
    expect(sm2.castingTime).toBe(sm1.castingTime);
    expect(sm2.range).toBe(sm1.range);
    expect(sm2.duration).toBe(sm1.duration);
    expect(sm2.effect).toBe(spell('summon-monster-ii').effect);
    expect(inheritedFrom.range?.id).toBe('summon-monster-i');
    expect(inheritedFrom.effect).toBeUndefined();
  });

  it('credits the spell a value really came from in a chain', () => {
    const effective = getEffectiveSpell(spell('charm-monster-mass'));
    expect(effective.base?.id).toBe('charm-monster');
    expect(effective.inheritedFrom.castingTime?.id).toBe('charm-person');
    expect(inheritanceSources(effective).map(s => s.id)).toContain('charm-person');
  });

  it('does not give a Personal spell the base spell\'s save or spell resistance', () => {
    const { spell: flight } = getEffectiveSpell(spell('overland-flight'));
    expect(flight.castingTime).toBe(spell('fly').castingTime);
    expect(flight.savingThrow).toBe('');
    expect(flight.spellResistance).toBe('');
  });

  it('inherits material components only when the spell has an M component', () => {
    const fireball = spell('fireball');
    expect(fireball.materialComponent).toBeTruthy();
    const derived = (components: string): Spell => ({
      ...fireball,
      id: 'fake-derived',
      components,
      materialComponent: undefined,
      basedOn: 'fireball',
    });
    expect(getEffectiveSpell(derived('V, S')).spell.materialComponent).toBeUndefined();
    expect(getEffectiveSpell(derived('V, S, M')).spell.materialComponent).toBe(fireball.materialComponent);
  });

  it('leaves complete spells unchanged', () => {
    const fireball = spell('fireball');
    expect(getEffectiveSpell(fireball).spell).toBe(fireball);
  });

  it('leaves no SRD spell without components, casting time, range, or duration', () => {
    const incomplete = SPELLS.map(s => getEffectiveSpell(s).spell)
      .filter(s => !s.components || !s.castingTime || !s.range || !s.duration)
      .map(s => s.name);
    expect(incomplete).toEqual([]);
  });
});

describe('Markdown export with inheritance and calculations', () => {
  it('marks inherited fields and adds calculated values', () => {
    const md = spellToMarkdown(spell('summon-monster-ii'), '##', {
      glossaryMode: 'off',
      caster: { casterLevel: 13, abilityModifier: 4, characterClass: 'Wizard' },
    });
    expect(md).toContain('- **Range:** Close (25 ft. + 5 ft./2 levels) [55] †');
    expect(md).toContain('- † From Summon Monster I');
  });

  it('fills in calc comments from the source text', () => {
    const md = spellToMarkdown(spell('magic-missile'), '##', {
      glossaryMode: 'off',
      caster: { casterLevel: 5, characterClass: 'Wizard' },
    });
    expect(md).toContain('at 9th level or higher. \\[3 missiles\\]');
    expect(md).not.toContain('<!--');
  });
});
