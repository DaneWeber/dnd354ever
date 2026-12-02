/**
 * Rules glossary: definitions of game terms (currently SRD conditions) that
 * spell descriptions reference without explaining.
 *
 * Text is Open Game Content from the D&D 3.5 System Reference Document
 * (Condition Summary), licensed under the Open Game License v1.0a.
 *
 * Each entry lists the patterns that indicate a spell description uses the
 * term. Descriptions rarely use the bare condition word ("fascinates",
 * "nauseating", "paralysis"), so patterns cover the useful inflections.
 * Matching is case-insensitive and runs against text with Markdown emphasis
 * removed. Some conditions are deliberately left out because the words are
 * too common to be meaningful references (dead, dying, disabled, stable,
 * turned, checked, grappling).
 */

export type GlossaryCategory = 'condition';

export interface GlossaryEntry {
  id: string;
  term: string;
  category: GlossaryCategory;
  /** Markdown definition. */
  text: string;
  /** Patterns that indicate a description references this term. */
  patterns: RegExp[];
  /** Spell ids that should not get this entry (e.g. they define it themselves). */
  excludeSpells?: string[];
}

/**
 * Spells whose descriptions merely list many conditions they cure, report, or
 * grant immunity to. Defining every listed condition would add a page of text
 * for little benefit, so these spells get no glossary entries.
 */
export const GLOSSARY_EXCLUDED_SPELLS: ReadonlySet<string> = new Set([
  'freedom',
  'heal',
  'iron-body',
  'permanency',
  'restoration',
  'restoration-greater',
  'restoration-lesser',
  'status',
]);

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'ability-damaged',
    term: 'Ability Damaged',
    category: 'condition',
    patterns: [/\bability (score )?damage(d)?\b/i, /\bpoints? of (strength|dexterity|constitution|intelligence|wisdom|charisma) damage\b/i],
    text: 'The character has temporarily lost 1 or more ability score points. Lost points return at a rate of 1 per day unless noted otherwise by the condition dealing the damage. A character with Strength 0 falls to the ground and is helpless. A character with Dexterity 0 is paralyzed. A character with Constitution 0 is dead. A character with Intelligence, Wisdom, or Charisma 0 is unconscious. Ability damage is different from penalties to ability scores, which go away when the conditions causing them go away.',
  },
  {
    id: 'ability-drained',
    term: 'Ability Drained',
    category: 'condition',
    patterns: [/\bability (score )?drain(ed)?\b/i, /\bpoints? of (strength|dexterity|constitution|intelligence|wisdom|charisma) drain\b/i],
    text: 'The character has permanently lost 1 or more ability score points. The character can regain drained points only through magical means. A character with Strength 0 falls to the ground and is helpless. A character with Dexterity 0 is paralyzed. A character with Constitution 0 is dead. A character with Intelligence, Wisdom, or Charisma 0 is unconscious.',
  },
  {
    id: 'blinded',
    term: 'Blinded',
    category: 'condition',
    patterns: [/\bblind(ed|s|ness)?\b/i],
    text: 'The character cannot see. He takes a –2 penalty to Armor Class, loses his Dexterity bonus to AC (if any), moves at half speed, and takes a –4 penalty on Search checks and on most Strength- and Dexterity-based skill checks. All checks and activities that rely on vision (such as reading and Spot checks) automatically fail. All opponents are considered to have total concealment (50% miss chance) to the blinded character. Characters who remain blinded for a long time grow accustomed to these drawbacks and can overcome some of them.',
  },
  {
    id: 'confused',
    term: 'Confused',
    category: 'condition',
    patterns: [/\bconfused\b/i, /\bconfusion\b/i],
    // These spells print the full confusion table themselves.
    excludeSpells: ['confusion', 'confusion-lesser'],
    text: 'A confused character’s actions are determined by rolling d% at the beginning of his turn: 01–10, attack caster with melee or ranged weapons (or close with caster if attacking is not possible); 11–20, act normally; 21–50, do nothing but babble incoherently; 51–70, flee away from caster at top possible speed; 71–100, attack nearest creature (for this purpose, a familiar counts as part of the subject’s self). A confused character who can’t carry out the indicated action does nothing but babble incoherently. Attackers are not at any special advantage when attacking a confused character. Any confused character who is attacked automatically attacks its attackers on its next turn, as long as it is still confused when its turn comes. A confused character does not make attacks of opportunity against any creature that it is not already devoted to attacking (either because of its most recent action or because it has just been attacked).',
  },
  {
    id: 'cowering',
    term: 'Cowering',
    category: 'condition',
    patterns: [/\bcower(s|ing)?\b/i],
    text: 'The character is frozen in fear and can take no actions. A cowering character takes a –2 penalty to Armor Class and loses her Dexterity bonus (if any).',
  },
  {
    id: 'dazed',
    term: 'Dazed',
    category: 'condition',
    patterns: [/\bdaze[ds]?\b/i],
    text: 'The creature is unable to act normally. A dazed creature can take no actions, but has no penalty to AC.\n\nA dazed condition typically lasts 1 round.',
  },
  {
    id: 'dazzled',
    term: 'Dazzled',
    category: 'condition',
    patterns: [/\bdazzle[ds]?\b/i],
    text: 'The creature is unable to see well because of overstimulation of the eyes. A dazzled creature takes a –1 penalty on attack rolls, Search checks, and Spot checks.',
  },
  {
    id: 'deafened',
    term: 'Deafened',
    category: 'condition',
    patterns: [/\bdeaf(ened|ens|ness)?\b/i],
    text: 'A deafened character cannot hear. She takes a –4 penalty on initiative checks, automatically fails Listen checks, and has a 20% chance of spell failure when casting spells with verbal components. Characters who remain deafened for a long time grow accustomed to these drawbacks and can overcome some of them.',
  },
  {
    id: 'energy-drained',
    term: 'Energy Drained',
    category: 'condition',
    patterns: [/\bnegative levels?\b/i, /\benergy drain(ed)?\b/i],
    text: 'The character gains one or more negative levels, which might permanently drain the character’s levels. If the subject has at least as many negative levels as Hit Dice, he dies. Each negative level gives a creature the following penalties: –1 penalty on attack rolls, saving throws, skill checks, ability checks; loss of 5 hit points; and –1 to effective level (for determining the power, duration, DC, and other details of spells or special abilities). In addition, a spellcaster loses one spell or spell slot from the highest spell level castable.',
  },
  {
    id: 'entangled',
    term: 'Entangled',
    category: 'condition',
    patterns: [/\bentangle[ds]?\b/i, /\bentangling\b/i],
    text: 'The character is ensnared. Being entangled impedes movement, but does not entirely prevent it unless the bonds are anchored to an immobile object or tethered by an opposing force. An entangled creature moves at half speed, cannot run or charge, and takes a –2 penalty on all attack rolls and a –4 penalty to Dexterity. An entangled character who attempts to cast a spell must make a Concentration check (DC 15 + the spell’s level) or lose the spell.',
  },
  {
    id: 'exhausted',
    term: 'Exhausted',
    category: 'condition',
    patterns: [/\bexhaust(ed|ion)\b/i],
    text: 'An exhausted character moves at half speed and takes a –6 penalty to Strength and Dexterity. After 1 hour of complete rest, an exhausted character becomes fatigued. A fatigued character becomes exhausted by doing something else that would normally cause fatigue.',
  },
  {
    id: 'fascinated',
    term: 'Fascinated',
    category: 'condition',
    patterns: [/\bfascinat(e|ed|es|ing|ion)\b/i],
    text: 'A fascinated creature is entranced by a supernatural or spell effect. The creature stands or sits quietly, taking no actions other than to pay attention to the fascinating effect, for as long as the effect lasts. It takes a –4 penalty on skill checks made as reactions, such as Listen and Spot checks. Any potential threat, such as a hostile creature approaching, allows the fascinated creature a new saving throw against the fascinating effect. Any obvious threat, such as someone drawing a weapon, casting a spell, or aiming a ranged weapon at the fascinated creature, automatically breaks the effect. A fascinated creature’s ally may shake it free of the spell as a standard action.',
  },
  {
    id: 'fatigued',
    term: 'Fatigued',
    category: 'condition',
    patterns: [/\bfatigue[ds]?\b/i],
    text: 'A fatigued character can neither run nor charge and takes a –2 penalty to Strength and Dexterity. Doing anything that would normally cause fatigue causes the fatigued character to become exhausted. After 8 hours of complete rest, fatigued characters are no longer fatigued.',
  },
  {
    id: 'flat-footed',
    term: 'Flat-Footed',
    category: 'condition',
    patterns: [/\bflat-footed\b/i],
    text: 'A character who has not yet acted during a combat is flat-footed, not yet reacting normally to the situation. A flat-footed character loses his Dexterity bonus to AC (if any) and cannot make attacks of opportunity.',
  },
  {
    id: 'frightened',
    term: 'Frightened',
    category: 'condition',
    patterns: [/\bfrighten(ed|s)?\b/i],
    text: 'A frightened creature flees from the source of its fear as best it can. If unable to flee, it may fight. A frightened creature takes a –2 penalty on all attack rolls, saving throws, skill checks, and ability checks. A frightened creature can use special abilities, including spells, to flee; indeed, the creature must use such means if they are the only way to escape.\n\nFrightened is like shaken, except that the creature must flee if possible. Panicked is a more extreme state of fear.',
  },
  {
    id: 'helpless',
    term: 'Helpless',
    category: 'condition',
    patterns: [/\bhelpless\b/i],
    text: 'A helpless character is paralyzed, held, bound, sleeping, unconscious, or otherwise completely at an opponent’s mercy. A helpless target is treated as having a Dexterity of 0 (–5 modifier). Melee attacks against a helpless target get a +4 bonus (equivalent to attacking a prone target). Ranged attacks gets no special bonus against helpless targets. Rogues can sneak attack helpless targets.\n\nAs a full-round action, an enemy can use a melee weapon to deliver a coup de grace to a helpless foe. An enemy can also use a bow or crossbow, provided he is adjacent to the target. The attacker automatically hits and scores a critical hit. (A rogue also gets her sneak attack damage bonus against a helpless foe when delivering a coup de grace.) If the defender survives, he must make a Fortitude save (DC 10 + damage dealt) or die.\n\nDelivering a coup de grace provokes attacks of opportunity.\n\nCreatures that are immune to critical hits do not take critical damage, nor do they need to make Fortitude saves to avoid being killed by a coup de grace.',
  },
  {
    id: 'incorporeal',
    term: 'Incorporeal',
    category: 'condition',
    patterns: [/\bincorporeal\b/i],
    text: 'Having no physical body. Incorporeal creatures are immune to all nonmagical attack forms. They can be harmed only by other incorporeal creatures, +1 or better magic weapons, spells, spell-like effects, or supernatural effects.',
  },
  {
    id: 'invisible',
    term: 'Invisible',
    category: 'condition',
    // Only creatures being or becoming invisible; "an invisible wall/force" is not the condition.
    patterns: [
      /\b(become|becomes|became|turns?|remains?|is|are|be|being|stays?) invisible\b/i,
      /\binvisible (creatures?|subjects?|characters?|beings?|foes?|opponents?|allies|ally|targets?|attackers?|enemies|enemy)\b/i,
    ],
    text: 'Visually undetectable. An invisible creature gains a +2 bonus on attack rolls against sighted opponents, and ignores its opponents’ Dexterity bonuses to AC (if any).',
  },
  {
    id: 'nauseated',
    term: 'Nauseated',
    category: 'condition',
    patterns: [/\bnause(a|ated|ates|ating|ous)\b/i],
    text: 'Experiencing stomach distress. Nauseated creatures are unable to attack, cast spells, concentrate on spells, or do anything else requiring attention. The only action such a character can take is a single move action per turn.',
  },
  {
    id: 'panicked',
    term: 'Panicked',
    category: 'condition',
    patterns: [/\bpanic(ked|s)?\b/i],
    text: 'A panicked creature must drop anything it holds and flee at top speed from the source of its fear, as well as any other dangers it encounters, along a random path. It can’t take any other actions. In addition, the creature takes a –2 penalty on all saving throws, skill checks, and ability checks. If cornered, a panicked creature cowers. A panicked creature can use special abilities, including spells, to flee; indeed, the creature must use such means if they are the only way to escape.\n\nPanicked is a more extreme state of fear than shaken or frightened.',
  },
  {
    id: 'paralyzed',
    term: 'Paralyzed',
    category: 'condition',
    patterns: [/\bparaly(ze|zed|zes|zing|sis)\b/i],
    text: 'A paralyzed character is frozen in place and unable to move or act. A paralyzed character has effective Dexterity and Strength scores of 0 and is helpless, but can take purely mental actions. A winged creature flying in the air at the time that it becomes paralyzed cannot flap its wings and falls. A paralyzed swimmer can’t swim and may drown. A creature can move through a space occupied by a paralyzed creature—ally or not. Each square occupied by a paralyzed creature, however, counts as 2 squares.',
  },
  {
    id: 'petrified',
    term: 'Petrified',
    category: 'condition',
    patterns: [/\bpetrif(ied|y|ies|ication)\b/i],
    text: 'A petrified character has been turned to stone and is considered unconscious. If a petrified character cracks or breaks, but the broken pieces are joined with the body as he returns to flesh, he is unharmed. If the character’s petrified body is incomplete when it returns to flesh, the body is likewise incomplete and there is some amount of permanent hit point loss and/or debilitation.',
  },
  {
    id: 'prone',
    term: 'Prone',
    category: 'condition',
    patterns: [/\bprone\b/i],
    text: 'The character is on the ground. An attacker who is prone has a –4 penalty on melee attack rolls and cannot use a ranged weapon (except for a crossbow). A defender who is prone gains a +4 bonus to Armor Class against ranged attacks, but takes a –4 penalty to AC against melee attacks.\n\nStanding up is a move-equivalent action that provokes an attack of opportunity.',
  },
  {
    id: 'shaken',
    term: 'Shaken',
    category: 'condition',
    patterns: [/\bshaken\b/i],
    text: 'A shaken character takes a –2 penalty on attack rolls, saving throws, skill checks, and ability checks.\n\nShaken is a less severe state of fear than frightened or panicked.',
  },
  {
    id: 'sickened',
    term: 'Sickened',
    category: 'condition',
    patterns: [/\bsicken(ed|s|ing)?\b/i],
    text: 'The character takes a –2 penalty on all attack rolls, weapon damage rolls, saving throws, skill checks, and ability checks.',
  },
  {
    id: 'staggered',
    term: 'Staggered',
    category: 'condition',
    patterns: [/\bstaggered\b/i],
    text: 'A character whose nonlethal damage exactly equals his current hit points is staggered. A staggered character may take a single move action or standard action each round (but not both, nor can she take full-round actions).\n\nA character whose current hit points exceed his nonlethal damage is no longer staggered; a character whose nonlethal damage exceeds his hit points becomes unconscious.',
  },
  {
    id: 'stunned',
    term: 'Stunned',
    category: 'condition',
    patterns: [/\bstun(ned|s|ning)?\b/i],
    text: 'A stunned creature drops everything held, can’t take actions, takes a –2 penalty to AC, and loses his Dexterity bonus to AC (if any).',
  },
  {
    id: 'unconscious',
    term: 'Unconscious',
    category: 'condition',
    patterns: [/\bunconscious(ness)?\b/i],
    text: 'Knocked out and helpless. Unconsciousness can result from having current hit points between –1 and –9, or from nonlethal damage in excess of current hit points.',
  },
];
