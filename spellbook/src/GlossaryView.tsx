import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { GlossaryMode, Spell } from './types';
import { collectGlossary, findGlossaryEntries } from './references';

/** Glossary content for one spell card: full definitions, or pointers to the appendix. */
export function SpellGlossary({ spell, mode }: { spell: Spell; mode: GlossaryMode }) {
  if (mode === 'off') return null;
  const entries = findGlossaryEntries(spell);
  if (entries.length === 0) return null;

  if (mode === 'appendix') {
    return (
      <div className="spell-glossary-pointer">
        See glossary: {entries.map(entry => entry.term).join(', ')}
      </div>
    );
  }

  return (
    <div className="spell-glossary" aria-label="Referenced rules">
      {entries.map(entry => (
        <div key={entry.id} className="glossary-entry">
          <Markdown remarkPlugins={[remarkGfm]}>{`**${entry.term}:** ${entry.text}`}</Markdown>
        </div>
      ))}
    </div>
  );
}

/** One deduplicated glossary covering every selected spell, printed after the spells. */
export function GlossaryAppendix({ spells }: { spells: Spell[] }) {
  const glossary = collectGlossary(spells);
  if (glossary.length === 0) return null;

  return (
    <section className="glossary-appendix">
      <h2>Glossary</h2>
      {glossary.map(({ entry, spellNames }) => (
        <div key={entry.id} className="glossary-entry">
          <Markdown remarkPlugins={[remarkGfm]}>{`**${entry.term}:** ${entry.text}`}</Markdown>
          <div className="glossary-used-by">Used by: {spellNames.join(', ')}</div>
        </div>
      ))}
    </section>
  );
}
