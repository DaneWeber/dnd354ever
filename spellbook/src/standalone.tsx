/* eslint-disable react-refresh/only-export-components -- loaded only by the CLI, never hot-reloaded */
/**
 * A spellbook as one self-contained HTML page: the same spell cards and
 * tracker the app prints, with the app's styles inlined. Used by
 * scripts/bnbSpellbook.mjs to make PDFs outside the browser; the app itself
 * never loads this file.
 */

import { renderToStaticMarkup } from 'react-dom/server';
import indexCss from './index.css?raw';
import appCss from './App.css?raw';
import type { SavedSpellbook } from './types';
import { SPELLS } from './spellData';
import { resolvePrintOptions } from './references';
import { PrintableSpells } from './PrintableSpells';
import { SpellTracker } from './SpellTracker';
import { sortSpells } from './spellbookLayout';

export { importBeefBrain, describeImport } from './beefbrain';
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
