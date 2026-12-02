/**
 * Tests for pre-calculated caster values.
 */

import { describe, it, expect } from 'vitest';
import {
  annotateDescription,
  annotatePerLevel,
  annotateRange,
  annotateStat,
  evaluateExpression,
  evaluateTemplate,
} from '../casterMath';

const CL = 13;

describe('annotateRange', () => {
  it.each([
    ['Close (25 ft. + 5 ft./2 levels)', 'Close (25 ft. + 5 ft./2 levels) [55]'],
    ['Medium (100 ft. + 10 ft./level)', 'Medium (100 ft. + 10 ft./level) [230]'],
    ['Long (400 ft. + 40 ft./level)', 'Long (400 ft. + 40 ft./level) [920]'],
    // Typo in the SRD data: missing slash. The category still identifies the formula.
    ['Medium (100 ft. + 10 ft. level)', 'Medium (100 ft. + 10 ft. level) [230]'],
    ['Personal or close (25 ft. + 5 ft./2 levels)', 'Personal or close (25 ft. + 5 ft./2 levels) [55]'],
    ['Close (25 ft. + 5 ft./2 levels)/ 100 ft.; see text', 'Close (25 ft. + 5 ft./2 levels) [55]/ 100 ft.; see text'],
    ['40 ft./level', '40 ft./level [520]'],
    ['1 mile/level', '1 mile/level [13]'],
    ['Touch', 'Touch'],
    ['Personal', 'Personal'],
  ])('%s', (input, expected) => {
    expect(annotateRange(input, CL)).toBe(expected);
  });
});

describe('annotatePerLevel', () => {
  it.each([
    // Durations
    ['Concentration +1 round/level (D)', 'Concentration +1 round/level [13] (D)'],
    ['1 min./level', '1 min./level [13]'],
    ['10 min./level (D)', '10 min./level [130] (D)'],
    ['2 hours/level (D)', '2 hours/level [26] (D)'],
    ['One day/level (D) or until discharged', 'One day/level [13] (D) or until discharged'],
    ['1 round + 1 round per three levels', '1 round + 1 round per three levels [5]'],
    ['10 rounds + 1 round/level (max 15 rounds)', '10 rounds + 1 round/level (max 15 rounds) [15]'],
    ['1 round /level (D)', '1 round /level [13] (D)'],
    ['Concentration, up to 10 min./ level (D)', 'Concentration, up to 10 min./ level [130] (D)'],
    ['1 hour/caster level or until discharged, then 1 round/caster level; see text',
      '1 hour/caster level [13] or until discharged, then 1 round/caster level [13]; see text'],
    ['One usage per two levels', 'One usage per two levels [6]'],
    ['Permanent or until discharged; until released or 1d4 days + one day/level; see text',
      'Permanent or until discharged; until released or 1d4 days + one day/level [13]; see text'],
    // Targets
    ['One creature/level, no two of which can be more than 30 ft. apart',
      'One creature/level [13], no two of which can be more than 30 ft. apart'],
    ['Up to one animal (Gargantuan or smaller) per two levels, no two of which can be more than 30 ft. apart',
      'Up to one animal (Gargantuan or smaller) per two levels [6], no two of which can be more than 30 ft. apart'],
    ['One creature plus one additional creature per four levels', 'One creature plus one additional creature per four levels [4]'],
    ['Up to 2 HD/level of plant creatures', 'Up to 2 HD/level [26] of plant creatures'],
    ['One touched object of up to 50 lb./level and 3 cu. ft./level',
      'One touched object of up to 50 lb./level [650] and 3 cu. ft./level [39]'],
    ['One location (up to a 10-ft. cube/level) or one object', 'One location (up to a 10-ft. cube/level [13]) or one object'],
    ['1 gem/3 caster levels', '1 gem/3 caster levels [4]'],
    ['One creature/2 levels, no two of which are more than 30 ft. apart',
      'One creature/2 levels [6], no two of which are more than 30 ft. apart'],
    ['Stone or stone object touched, up to 10 cu. ft. + 1 cu. ft./level',
      'Stone or stone object touched, up to 10 cu. ft. + 1 cu. ft./level [23]'],
    // Areas: a size adjective ("20-ft.") is not the amount
    ['One 20-ft. square/level', 'One 20-ft. square/level [13]'],
    ['30-ft. cube/level (S)', '30-ft. cube/level [13] (S)'],
    ['Two 10-ft. cubes per level (S)', 'Two 10-ft. cubes per level [26] (S)'],
    ['Up to one 10-ft. cube per two levels (S)', 'Up to one 10-ft. cube per two levels [6] (S)'],
    ['Up to 10-ft.-radius/level emanation centered on you', 'Up to 10-ft.-radius/level [130] emanation centered on you'],
    ['10 ft.-radius/level spread', '10 ft.-radius/level [130] spread'],
    ['Circle, centered on you, with a radius of 400 ft. + 40 ft./level',
      'Circle, centered on you, with a radius of 400 ft. + 40 ft./level [920]'],
    ['Water in a volume of 10 ft./level by 10 ft./level by 2 ft./level (S)',
      'Water in a volume of 10 ft./level [130] by 10 ft./level [130] by 2 ft./level [26] (S)'],
    // Effects
    ['Wall 4 ft./level wide, 2 ft./level high', 'Wall 4 ft./level [52] wide, 2 ft./level [26] high'],
    ['1-ft.-diameter/level sphere, centered around a creature', '1-ft.-diameter/level [13] sphere, centered around a creature'],
    ['Visual figment that cannot extend beyond four 10-ft. cubes + one 10-ft. cube/level (S)',
      'Visual figment that cannot extend beyond four 10-ft. cubes + one 10-ft. cube/level [17] (S)'],
    ['Ethereal 5 ft. by 8 ft. opening, 10 ft. deep + 5 ft. deep per three levels',
      'Ethereal 5 ft. by 8 ft. opening, 10 ft. deep + 5 ft. deep per three levels [30]'],
    ['A straight wall whose area is up to one 10-ft. square/level or a sphere or hemisphere with a radius of up to 5 ft./2 levels',
      'A straight wall whose area is up to one 10-ft. square/level [13] or a sphere or hemisphere with a radius of up to 5 ft./2 levels [30]'],
    // Passwall's depth grows only with levels beyond 9th; leave it alone.
    ['5 ft. by 8 ft. opening, 10 ft. deep plus 5 ft. deep per three additional levels',
      '5 ft. by 8 ft. opening, 10 ft. deep plus 5 ft. deep per three additional levels'],
    ['Instantaneous', 'Instantaneous'],
  ])('%s', (input, expected) => {
    expect(annotatePerLevel(input, CL)).toBe(expected);
  });
});

describe('annotateStat', () => {
  const ctx = { casterLevel: 13, abilityModifier: 4, spellLevel: 4 };

  it('matches the Rainbow Pattern example', () => {
    expect(annotateStat('range', 'Medium (100 ft. + 10 ft./level)', ctx)).toBe('Medium (100 ft. + 10 ft./level) [230]');
    expect(annotateStat('duration', 'Concentration +1 round/level (D)', ctx)).toBe('Concentration +1 round/level [13] (D)');
    expect(annotateStat('savingThrow', 'Will negates', ctx)).toBe('Will negates [18]');
  });

  it('only adds a DC when a save is called for', () => {
    expect(annotateStat('savingThrow', 'None', ctx)).toBe('None');
    expect(annotateStat('savingThrow', 'See text', ctx)).toBe('See text');
    expect(annotateStat('savingThrow', 'None or Will negates; see text', ctx)).toBe('None or Will negates; see text [18]');
  });

  it('leaves values unchanged when the caster stats are not set', () => {
    expect(annotateStat('range', 'Medium (100 ft. + 10 ft./level)', {})).toBe('Medium (100 ft. + 10 ft./level)');
    expect(annotateStat('savingThrow', 'Will negates', { casterLevel: 13, spellLevel: 4 })).toBe('Will negates');
  });

  it('calculates a DC without a caster level', () => {
    expect(annotateStat('savingThrow', 'Reflex half', { abilityModifier: 3, spellLevel: 3 })).toBe('Reflex half [16]');
  });
});

describe('annotateDescription', () => {
  const ctx = { casterLevel: 13, abilityModifier: 4, spellLevel: 3 };

  it('calculates capped damage dice', () => {
    expect(annotateDescription('deals 1d6 points of fire damage per caster level (maximum 10d6) to every creature', ctx))
      .toBe('deals 1d6 points of fire damage per caster level (maximum 10d6) \\[10d6\\] to every creature');
    expect(annotateDescription('1d4 points of fire damage per caster level (maximum 5d4)', { casterLevel: 3 }))
      .toBe('1d4 points of fire damage per caster level (maximum 5d4) \\[3d4\\]');
    expect(annotateDescription('1d8 points of damage per two caster levels (maximum 5d8)', ctx))
      .toBe('1d8 points of damage per two caster levels (maximum 5d8) \\[5d8\\]');
  });

  it('calculates capped bonuses', () => {
    expect(annotateDescription('cures 1d8 points of damage +1 point per caster level (maximum +5).', ctx))
      .toBe('cures 1d8 points of damage +1 point per caster level (maximum +5) \\[+5\\].');
  });

  it('replaces calc comments with their value', () => {
    expect(annotateDescription('Up to five missiles.<!-- calc: min(1 + (CL - 1) / 2, 5) -->', { casterLevel: 3 }))
      .toBe('Up to five missiles. \\[2\\]');
  });

  it('prefers a calc comment over an automatic calculation of the same text', () => {
    expect(annotateDescription('1d6 points of damage per caster level (maximum 10d6)<!-- calc: {min(CL, 10)}d6 + {CL} -->', ctx))
      .toBe('1d6 points of damage per caster level (maximum 10d6) \\[10d6 + 13\\]');
  });

  it('removes calc comments and other comments when values are unavailable', () => {
    expect(annotateDescription('Text.<!-- calc: CL * 10 --> More.<!-- a note -->', {})).toBe('Text. More.');
    expect(annotateDescription('1d6 per caster level (maximum 10d6)', {})).toBe('1d6 per caster level (maximum 10d6)');
  });
});

describe('evaluateExpression', () => {
  const ctx = { casterLevel: 13, abilityModifier: 4, spellLevel: 4 };

  it.each([
    ['CL', 13],
    ['CL / 2', 6],
    ['1 + (CL - 1) / 2', 7],
    ['min(1 + (CL - 1) / 2, 5)', 5],
    ['max(1, CL / 4)', 3],
    ['DC', 18],
    ['MOD + SL', 8],
    ['-2 + cl', 11],
    ['ceil(CL / 2)', 6],
  ])('%s = %d', (expression, expected) => {
    expect(evaluateExpression(expression, ctx)).toBe(expected);
  });

  it('rejects unknown names and stray characters', () => {
    expect(() => evaluateExpression('HP + 1', ctx)).toThrow(/Unknown name/);
    expect(() => evaluateExpression('CL; alert(1)', ctx)).toThrow();
  });

  it('fills a template', () => {
    expect(evaluateTemplate('{min(CL, 10)}d6', ctx)).toBe('10d6');
    expect(evaluateTemplate('{CL * 10} ft.', ctx)).toBe('130 ft.');
    expect(evaluateTemplate('MOD', {})).toBeUndefined();
  });
});
