# Plan: Print What a Spell References

Goal: a printed spellbook should not send you to another book mid-combat. When a spell
mentions a condition, a rules term, or another spell, the printout can carry that text too,
with controls so a full spellbook doesn't become a ream of paper.

All options are stored per spellbook in `SavedSpellbook.printOptions` (so they travel with
JSON export/import) and resolved through `resolvePrintOptions()` in `src/references.ts`.
The Markdown export honors the same options as the on-screen and printed view.

## Phase 1: Condition glossary (done)

- `src/glossary.ts`: the 29 SRD conditions that spells meaningfully reference (OGL text from
  the SRD Condition Summary), each with inflection patterns ("fascinates", "nauseating",
  "paralysis").
- `src/references.ts`: detection, which strips Markdown emphasis first so `_confused,_`
  still matches.
- Option **Rules glossary**: *Under each spell* (default) / *Glossary at end* (one
  deduplicated appendix, with "See glossary: …" under each spell and "Used by: …" under
  each entry) / *Off*.
- Noise control:
  - Words too common to mean the condition are left out (dead, dying, disabled, stable,
    turned, checked, grappling).
  - *Invisible* matches only creatures being or becoming invisible, not "an invisible
    wall of force".
  - Spells that only list conditions they cure or report (Heal, Status, the Restoration
    family, and others) are excluded via `GLOSSARY_EXCLUDED_SPELLS`.
  - Entries can skip spells that define the term themselves (`excludeSpells`, e.g.
    Confusion).
- Coverage today: 130 of 653 spells get at least one entry, 177 entries total.

## Phase 2: Inherit from the base spell ("This spell functions like …")

139 spells say they function like another spell. In 126 of them the stat block is
**incomplete**, because the SRD omits every field that is the same as the base spell.
Summon Monster II prints today with no components, casting time, range, duration, or save.

Measured feasibility: 138 of 139 base spells resolve automatically from the first italicized
spell name after "functions like" / "as". The miss, Mass Bear's Endurance, has a stray
character in its data. Chains are at most 2 deep (e.g. a Mass spell → its base).

### 2a. Complete stat blocks (done, always on)

Implemented in `src/inheritance.ts` (detection is at render time, so homebrew `.ts` spells
work too; `basedOn` overrides it). 144 spells now resolve to a base. Source fixes made
along the way: Mass Bear's Endurance (stray space), Hold Portal (`Component:` parser
alias), Lesser Confusion (missing stat lines), and Summon Monster VII–IX (missing Effect
line, which would otherwise inherit Summon Monster I's "One summoned creature"). Every spell
now has components, casting time, range, and duration. Caster-level calculations
(`src/casterMath.ts`) shipped alongside; see the README.

Original plan:

- Add `basedOn?: string` (spell id) to `Spell`, computed in `scripts/parseMarkdownSpells.js`
  at generation time. Homebrew files can set it explicitly to override or fill a miss.
- At render time, fill each **missing** stat field from the base spell (resolved
  transitively, with a cycle guard). Fields the derived spell states always win, which
  is the SRD's own convention.
- Mark inherited values subtly (e.g. a small "†" with a footnote naming the base spell), so
  readers know where they came from.
- Costs almost no paper, and it fixes cards that are broken today. It could arguably be
  always-on rather than an option.
- Also look at the 9 spells missing stats without a "functions like" sentence (Lesser
  Confusion, Hold Portal, Overland Flight, Mass Resist Energy, and others). These are likely
  parser or data issues.

### 2b. Include the base spell's text (option, default: off)

Option **Base spell text**: *Off* / *Only if not already in this spellbook* / *Always*.

- Render the base description under the derived spell in a visually distinct block:
  "From *Summon Monster I*:" followed by its description, material components, and tables.
  For chains, include each ancestor once, nearest first.
- *Only if not already in this spellbook* is the paper-saving middle ground. If Summon
  Monster I is in the book, Summon Monster II says "See *Summon Monster I*" instead.
- The biggest bases are Summon Monster I (used by 9 spells), Summon Nature's Ally I (8),
  Conjure Ice Beast I (8), and Symbol of Death (7). Without dedupe, a summoner's book would
  repeat the Summon Monster I text 9 times, so the dedupe mode matters.
- Glossary detection should run on the inherited text too, so conditions defined in the base
  spell get definitions.

## Phase 3: More glossary categories

Each category gets a checkbox under the Rules glossary option, so the glossary does not grow
all-or-nothing. Where structured fields exist, detection uses them instead of text matching,
which is precise and free of noise.

| Category | Examples | Detection | Value |
| --- | --- | --- | --- |
| Subschool rules | Summoning, Calling, Teleportation, Compulsion, Charm, Figment, Glamer, Pattern, Phantasm, Shadow, Scrying | `spell.subschool` field | High: every summon/illusion relies on these rules |
| Descriptors | Mind-Affecting, Fear, Language-Dependent, Death, Force, Evil/Good/Law/Chaos | `spell.descriptor` field | Medium |
| Combat terms | Concealment / total concealment, cover, touch attack, ranged touch attack, attack of opportunity, coup de grace, grapple | text patterns | Medium |
| Spell mechanics | Aiming (ray, spread, burst, emanation), Will disbelief, "Fortitude partial", dismissible (D), concentration | stat-block fields + text | Medium |

Source text is the SRD Magic Overview, Combat, and Special Abilities chapters (OGL). Check
`../rules/magic.md` first, in case house rules there should replace SRD wording.

## Phase 4: Other spells mentioned in passing (option, default: off)

1,311 italicized phrases in descriptions exactly match spell names. Most are passing mentions
(Guards and Wards names a dozen spells, and Permanency lists 30), so full text is the wrong
default. Options:

- **Compact "Referenced spells" line**: name, level, and one-line summary, e.g.
  "*Fog cloud* (Wiz 2): fog obscures vision beyond 5 ft." This needs a `summary` field,
  which the SRD spell lists already provide per spell.
- **Promote specific mentions to "base"** when the wording is "like that created by
  _X_" (Stinking Cloud → Fog Cloud), reusing Phase 2b's rendering.

## Phase 5: Keeping paper under control

- One **Print options** panel replaces the separate button rows. The panel shows a live
  estimate: "+14 definitions, about 1.5 pages".
- Per-term opt-out ("I know what Prone means"), stored as `printOptions.hiddenTerms`.
- A *Compact* typography preset for glossary and inherited blocks.
- Appendix-mode extras: a page or spell back-reference per entry, and
  `break-before: page` (already applied) so the glossary can be printed separately.

## Suggested order

1. **2a** (stat inheritance). It fixes visibly broken cards and the parser work is small.
2. **2b** (base spell text with dedupe mode).
3. **Phase 3 subschools**. Structured detection and high value.
4. Phase 5 print-options panel, once three or more options exist.
5. Phase 3 remaining categories, then Phase 4.
