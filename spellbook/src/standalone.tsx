/* eslint-disable react-refresh/only-export-components -- loaded only by the CLI, never hot-reloaded */
/**
 * A spellbook as one self-contained HTML page: the same spell cards and
 * tracker the app prints, with the app's styles inlined. The app itself never
 * loads this file. It is the library other projects get when they install
 * this package (`npm run build:cli` bundles it into dist-cli/index.mjs), and
 * scripts/bnbSpellbook.mjs uses it to make PDFs.
 */

import { renderToStaticMarkup } from 'react-dom/server';
import indexCss from './index.css?raw';
import appCss from './App.css?raw';
import type { SavedSpellbook } from './types';
import { importBeefBrain } from './beefbrain';
import { SPELLS } from './spellData';
import { resolvePrintOptions } from './references';
import { PrintableSpells } from './PrintableSpells';
import { SpellTracker } from './SpellTracker';
import { sortSpells } from './spellbookLayout';

export { importBeefBrain, describeImport } from './beefbrain';
export type { BeefBrainImport } from './beefbrain';
export type { SavedSpellbook, Spell } from './types';
export { SPELLS };

export interface StandaloneOptions {
  /** Print the preparation and casting tracker after the spells. Default true. */
  tracker?: boolean;
}

const STANDALONE_CSS = `
.standalone-title { margin: 0 0 0.5rem; color: #8b2323; font-size: 1.4rem; column-span: all; }
.standalone-tracker { break-before: page; page-break-before: always; }
.standalone-tracker .standalone-title { font-size: 1.1rem; }
`;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function renderSpellbookHtml(
  spellbook: SavedSpellbook,
  { tracker = true }: StandaloneOptions = {}
): string {
  const characterClass = spellbook.characterClass;
  const chosen = new Set(spellbook.selectedSpells);
  const spells = sortSpells(SPELLS.filter(spell => chosen.has(spell.id)), 'level', characterClass);
  const { glossary } = resolvePrintOptions(spellbook.printOptions);

  const body = renderToStaticMarkup(
    <div className="app">
      <div id="printable-section" className="spellbook">
        <h1 className="standalone-title">{spellbook.name} Spellbook</h1>
        <PrintableSpells
          spells={spells}
          glossaryMode={glossary}
          caster={{
            casterLevel: spellbook.casterLevel,
            abilityModifier: spellbook.castingAbilityModifier,
            characterClass,
          }}
        />
      </div>
      {tracker && characterClass && (
        <div id="summary-section" className="spellbook standalone-tracker">
          <h2 className="standalone-title">{spellbook.name}: Preparation &amp; Casting Tracker</h2>
          <SpellTracker
            spells={spells}
            characterClass={characterClass}
            spellSlots={spellbook.spellSlots}
          />
        </div>
      )}
    </div>
  );

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(spellbook.name)} Spellbook</title>
<style>
${indexCss}
${appCss}
${STANDALONE_CSS}
</style>
</head>
<body>
${body}
</body>
</html>
`;
}

/**
 * Every spellbook for a BeefBrain character sheet, as HTML pages, from the
 * text of its .bnb.yaml file. `report` lists spells matched by a guess or not
 * found. Throws if the text is not a character sheet with spells.
 */
export function renderBeefBrainSheet(yamlText: string, options: StandaloneOptions = {}) {
  const result = importBeefBrain(yamlText, SPELLS);
  return {
    characterName: result.characterName,
    spellbooks: result.spellbooks.map(spellbook => ({
      name: spellbook.name,
      characterClass: spellbook.characterClass!,
      html: renderSpellbookHtml(spellbook, options),
    })),
    report: { guessed: result.guessed, unmatched: result.unmatched },
  };
}
