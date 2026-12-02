/**
 * Pre-calculated values for a specific caster: per-level ranges, durations,
 * targets, and areas, save DCs, and math in descriptions.
 *
 * Nothing is replaced. Each calculated value is inserted in [brackets] right
 * after the text it was calculated from:
 *
 *   Medium (100 ft. + 10 ft./level) [230]
 *   Concentration +1 round/level [13] (D)
 *   Will negates [18]
 *
 * As always in 3.5, fractions round down.
 */

import type { Spell } from './types';

export interface CasterContext {
  casterLevel?: number;
  abilityModifier?: number;
  /** Level of the spell for the spellbook's class. */
  spellLevel?: number;
}

/** The caster's stats, as saved with a spellbook. */
export interface CasterStats {
  casterLevel?: number;
  abilityModifier?: number;
  characterClass?: string | null;
}

/** The context for one spell: the spell level depends on the spellbook's class. */
export const casterContextFor = (spell: Spell, stats: CasterStats): CasterContext => ({
  casterLevel: stats.casterLevel,
  abilityModifier: stats.abilityModifier,
  spellLevel: stats.characterClass ? spell.level[stats.characterClass] : undefined,
});

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};
const NUMBER_WORD = Object.keys(NUMBER_WORDS).join('|');

const toNumber = (token: string): number =>
  NUMBER_WORDS[token.toLowerCase()] ?? parseInt(token, 10);

const bracket = (value: string | number) => ` [${value}]`;

/** Insert strings at positions in text without changing anything else. */
function insertAll(text: string, inserts: { at: number; value: string }[]): string {
  let result = text;
  for (const { at, value } of [...inserts].sort((a, b) => b.at - a.at)) {
    result = result.slice(0, at) + value + result.slice(at);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Stat-block lines
// ---------------------------------------------------------------------------

/**
 * "/level", "/2 levels", "per three levels", "/caster level".
 * "per three additional levels" (levels beyond some threshold) is not matched.
 */
const RATE = new RegExp(
  String.raw`\s*(?:\/\s*|\bper\s+)(?:(\d+|${NUMBER_WORD})\s*)?(?:caster\s+)?levels?\b`,
  'gi'
);

/**
 * Numbers that can be an amount. A size adjective such as the "20-ft." in
 * "One 20-ft. square/level" is not an amount, but "10-ft.-radius/level" is.
 * Dice ("1d4 days") are not amounts either.
 */
const AMOUNT = new RegExp(String.raw`\b\d+d\d+\b|\b(\d+)(-ft\.?(?=\s))?|\b(${NUMBER_WORD})\b`, 'gi');

function lastAmount(text: string): number | undefined {
  let found: number | undefined;
  for (const match of text.matchAll(AMOUNT)) {
    if (match[1] !== undefined && !match[2]) found = toNumber(match[1]);
    else if (match[3] !== undefined) found = toNumber(match[3]);
  }
  return found;
}

const DELIMITER = /[;,+]|\bplus\b/gi;

/** The last delimiter: `start` is where it begins, `index` where the text after it begins. */
function lastDelimiter(text: string): { start: number; index: number; isPlus: boolean } | undefined {
  let found: { start: number; index: number; isPlus: boolean } | undefined;
  for (const match of text.matchAll(DELIMITER)) {
    found = {
      start: match.index!,
      index: match.index! + match[0].length,
      isPlus: match[0] === '+' || /plus/i.test(match[0]),
    };
  }
  return found;
}

const CAP = /^\s*\(max(?:imum)?\.?\s+(\d+)[^)]*\)/i;

/**
 * Annotate every per-level expression in a stat-block value.
 * "10 rounds + 1 round/level (max 15 rounds)" → "… (max 15 rounds) [15]".
 */
export function annotatePerLevel(text: string, casterLevel: number): string {
  const inserts: { at: number; value: string }[] = [];
  let lastEnd = 0;

  for (const rate of text.matchAll(RATE)) {
    const start = rate.index!;
    const divisor = rate[1] ? toNumber(rate[1]) : 1;
    const before = text.slice(lastEnd, start);
    const delimiter = lastDelimiter(before);
    const amountText = delimiter ? before.slice(delimiter.index) : before;
    const amount = lastAmount(amountText) ?? 1;

    // "25 ft. + 5 ft./2 levels": the number before "+" is a base amount.
    let base = 0;
    if (delimiter?.isPlus) {
      const head = before.slice(0, delimiter.start);
      const headDelimiter = lastDelimiter(head);
      base = lastAmount(headDelimiter ? head.slice(headDelimiter.index) : head) ?? 0;
    }

    let value = base + amount * Math.floor(casterLevel / divisor);
    let end = start + rate[0].length;
    const cap = text.slice(end).match(CAP);
    if (cap) {
      value = Math.min(value, parseInt(cap[1], 10));
      end += cap[0].length;
    }

    inserts.push({ at: end, value: bracket(value) });
    lastEnd = end;
  }

  return insertAll(text, inserts);
}

const RANGE_CATEGORY = /\b(close|medium|long)\b(\s*\([^)]*\))?/gi;
const RANGE_FEET: Record<string, (cl: number) => number> = {
  close: cl => 25 + 5 * Math.floor(cl / 2),
  medium: cl => 100 + 10 * cl,
  long: cl => 400 + 40 * cl,
};

/** Range uses the standard Close/Medium/Long formulas when it names one. */
export function annotateRange(range: string, casterLevel: number): string {
  const inserts: { at: number; value: string }[] = [];
  for (const match of range.matchAll(RANGE_CATEGORY)) {
    // "Close" alone could be prose; require the parenthetical formula.
    if (!match[2]) continue;
    inserts.push({
      at: match.index! + match[0].length,
      value: bracket(RANGE_FEET[match[1].toLowerCase()](casterLevel)),
    });
  }
  return inserts.length > 0 ? insertAll(range, inserts) : annotatePerLevel(range, casterLevel);
}

export const saveDC = (ctx: CasterContext): number | undefined =>
  ctx.abilityModifier === undefined || ctx.spellLevel === undefined
    ? undefined
    : 10 + ctx.spellLevel + ctx.abilityModifier;

/** Appends the DC to a saving throw line that calls for a save. */
export function annotateSavingThrow(savingThrow: string, ctx: CasterContext): string {
  const dc = saveDC(ctx);
  if (dc === undefined || !/\b(Will|Fortitude|Reflex)\b/i.test(savingThrow)) return savingThrow;
  return savingThrow + bracket(dc);
}

export type StatField = 'range' | 'target' | 'area' | 'effect' | 'duration' | 'savingThrow';

/** A stat-block value with calculated values inserted, or unchanged if they can't be calculated. */
export function annotateStat(field: StatField, value: string, ctx: CasterContext): string {
  if (field === 'savingThrow') return annotateSavingThrow(value, ctx);
  if (ctx.casterLevel === undefined) return value;
  if (field === 'range') return annotateRange(value, ctx.casterLevel);
  return annotatePerLevel(value, ctx.casterLevel);
}

// ---------------------------------------------------------------------------
// Descriptions
// ---------------------------------------------------------------------------

const CALC_COMMENT = /<!--\s*calc:\s*([\s\S]*?)\s*-->/g;
const ANY_COMMENT = /<!--[\s\S]*?-->/g;
const FOLLOWED_BY_CALC = /^\s*<!--\s*calc:/;

/** "1d6 points of fire damage per caster level (maximum 10d6)" */
const DICE_PER_LEVEL = new RegExp(
  String.raw`\b(\d+)d(\d+)[^.;()]{0,60}?\bper\s+(?:(\d+|${NUMBER_WORD})\s+)?(?:caster\s+)?levels?\b[^.;(]{0,20}\(maximum\s+(\d+)d\d+\)`,
  'gi'
);
/** "+1 point per caster level (maximum +5)" */
const BONUS_PER_LEVEL = /\+\s?(\d+)\s+(?:points?\s+)?per\s+(?:caster\s+)?level\s+\(maximum\s+\+?(\d+)\)/gi;

/** Markdown-safe bracket, so "[10d6]" is never read as a link. */
const mdBracket = (value: string | number) => ` \\[${value}\\]`;

function annotateDescriptionPatterns(text: string, casterLevel: number): string {
  const inserts: { at: number; value: string }[] = [];
  const add = (match: RegExpMatchArray, value: string) => {
    const end = match.index! + match[0].length;
    if (!FOLLOWED_BY_CALC.test(text.slice(end))) inserts.push({ at: end, value: mdBracket(value) });
  };

  for (const match of text.matchAll(DICE_PER_LEVEL)) {
    const [, perStep, die, divisor, maxDice] = match;
    const steps = Math.floor(casterLevel / (divisor ? toNumber(divisor) : 1));
    const dice = Math.max(1, Math.min(parseInt(perStep, 10) * steps, parseInt(maxDice, 10)));
    add(match, `${dice}d${die}`);
  }
  for (const match of text.matchAll(BONUS_PER_LEVEL)) {
    const [, perLevel, max] = match;
    add(match, `+${Math.min(parseInt(perLevel, 10) * casterLevel, parseInt(max, 10))}`);
  }
  return insertAll(text, inserts);
}

/**
 * The description with calculated values inserted, ready for Markdown.
 * Always removes HTML comments, which would otherwise print as text.
 */
export function annotateDescription(description: string, ctx: CasterContext): string {
  let text = description;
  if (ctx.casterLevel !== undefined) {
    text = annotateDescriptionPatterns(text, ctx.casterLevel);
  }
  text = text.replace(CALC_COMMENT, (_comment, template: string) => {
    const value = evaluateTemplate(template, ctx);
    return value === undefined ? '' : mdBracket(value);
  });
  return text.replace(ANY_COMMENT, '');
}

// ---------------------------------------------------------------------------
// <!-- calc: … --> templates
// ---------------------------------------------------------------------------

/**
 * Evaluates a calc template. Text in {braces} is an expression; the rest is
 * kept as written. With no braces, the whole template is one expression.
 *
 *   <!-- calc: min(1 + (CL - 1) / 2, 5) -->   → [5]
 *   <!-- calc: {min(CL, 10)}d6 -->            → [10d6]
 *   <!-- calc: {CL * 10} ft. -->              → [130 ft.]
 *
 * Returns undefined if a value the template needs isn't set.
 */
export function evaluateTemplate(template: string, ctx: CasterContext): string | undefined {
  try {
    if (!template.includes('{')) return String(evaluateExpression(template, ctx));
    return template.replace(/\{([^}]*)\}/g, (_m, expr: string) => String(evaluateExpression(expr, ctx)));
  } catch {
    return undefined;
  }
}

class MissingValue extends Error {}

/**
 * A tiny arithmetic language: numbers, CL (caster level), MOD (casting
 * ability modifier), SL (spell level), DC (save DC), + - * /, parentheses,
 * and min, max, floor, ceil. Division rounds down.
 */
export function evaluateExpression(expression: string, ctx: CasterContext): number {
  const tokens = expression.match(/\d+(?:\.\d+)?|[A-Za-z]+|[-+*/(),]/g) ?? [];
  if (tokens.join('') !== expression.replace(/\s+/g, '')) {
    throw new Error(`Unexpected character in calc expression: ${expression}`);
  }
  let position = 0;
  const peek = () => tokens[position];
  const next = () => tokens[position++];
  const expect = (token: string) => {
    if (next() !== token) throw new Error(`Expected "${token}" in calc expression: ${expression}`);
  };

  const variable = (name: string): number => {
    const values: Record<string, number | undefined> = {
      CL: ctx.casterLevel,
      MOD: ctx.abilityModifier,
      SL: ctx.spellLevel,
      DC: saveDC(ctx),
    };
    if (!(name in values)) throw new Error(`Unknown name "${name}" in calc expression: ${expression}`);
    const value = values[name];
    if (value === undefined) throw new MissingValue(name);
    return value;
  };

  const functions: Record<string, (args: number[]) => number> = {
    min: args => Math.min(...args),
    max: args => Math.max(...args),
    floor: ([x]) => Math.floor(x),
    ceil: ([x]) => Math.ceil(x),
  };

  const primary = (): number => {
    const token = next();
    if (token === undefined) throw new Error(`Incomplete calc expression: ${expression}`);
    if (token === '(') {
      const value = sum();
      expect(')');
      return value;
    }
    if (token === '-') return -primary();
    if (/^\d/.test(token)) return parseFloat(token);
    const name = token.toLowerCase();
    if (name in functions && peek() === '(') {
      next();
      const args = [sum()];
      while (peek() === ',') {
        next();
        args.push(sum());
      }
      expect(')');
      return functions[name](args);
    }
    return variable(token.toUpperCase());
  };

  const product = (): number => {
    let value = primary();
    while (peek() === '*' || peek() === '/') {
      const op = next();
      const right = primary();
      value = op === '*' ? value * right : Math.floor(value / right);
    }
    return value;
  };

  const sum = (): number => {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const right = product();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  };

  const result = sum();
  if (position !== tokens.length) throw new Error(`Unexpected "${peek()}" in calc expression: ${expression}`);
  return result;
}
