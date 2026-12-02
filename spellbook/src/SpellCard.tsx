import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { GlossaryMode, Spell } from './types';
import { getEffectiveSpell, inheritanceSources, type InheritableField } from './inheritance';
import {
  annotateDescription,
  annotateStat,
  casterContextFor,
  type CasterStats,
  type StatField,
} from './casterMath';
import { SpellGlossary } from './GlossaryView';

export const INHERITED_MARK = '†';

const STAT_ROWS: { field: InheritableField & keyof Spell; label: string; calc?: StatField }[] = [
  { field: 'components', label: 'Components' },
  { field: 'castingTime', label: 'Casting Time' },
  { field: 'range', label: 'Range', calc: 'range' },
  { field: 'target', label: 'Target', calc: 'target' },
  { field: 'area', label: 'Area', calc: 'area' },
  { field: 'effect', label: 'Effect', calc: 'effect' },
  { field: 'duration', label: 'Duration', calc: 'duration' },
  { field: 'savingThrow', label: 'Saving Throw', calc: 'savingThrow' },
  { field: 'spellResistance', label: 'Spell Resistance' },
];

const COMPONENT_ROWS: { field: InheritableField & keyof Spell; label: string }[] = [
  { field: 'materialComponent', label: 'Material Component' },
  { field: 'focus', label: 'Focus' },
  { field: 'arcaneFocus', label: 'Arcane Focus' },
  { field: 'arcaneMaterialComponent', label: 'Arcane Material Component' },
  { field: 'xpCost', label: 'XP Cost' },
];

/** Shows calculated " [n]" values distinctly from the printed rules text. */
function WithCalculations({ text }: { text: string }) {
  const parts = text.split(/( \[[^\]]+\])/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <span key={i} className="calc-value">{part}</span> : part
      )}
    </>
  );
}

export function SpellCard({
  spell: original,
  glossaryMode,
  caster,
}: {
  spell: Spell;
  glossaryMode: GlossaryMode;
  caster: CasterStats;
}) {
  const effective = getEffectiveSpell(original);
  const spell = effective.spell;
  const ctx = casterContextFor(spell, caster);
  const sources = inheritanceSources(effective);
  const mark = (field: InheritableField) =>
    effective.inheritedFrom[field] ? (
      <span className="inherited-mark" title={`From ${effective.inheritedFrom[field]!.name}`}>
        {INHERITED_MARK}
      </span>
    ) : null;
  const componentRows = COMPONENT_ROWS.filter(({ field }) => spell[field]);

  return (
    <div className="spell-card">
      <div className="spell-meta">
        <h2 className="spell-title">
          {spell.name}
          {spell.homebrew && <span className="homebrew-badge-large">Homebrew</span>}
        </h2>

        <div className="spell-school">
          <strong>{spell.school}</strong>
          {spell.subschool && ` (${spell.subschool})`}
          {spell.descriptor && ` [${spell.descriptor}]`}
        </div>

        <div className="spell-stats">
          <div className="stat-row">
            <strong>Level:</strong>{' '}
            {Object.entries(spell.level)
              .map(([cls, lvl]) => `${cls} ${lvl}`)
              .join(', ')}
          </div>
          {STAT_ROWS.filter(({ field }) => spell[field]).map(({ field, label, calc }) => {
            const value = spell[field] as string;
            return (
              <div key={field} className="stat-row">
                <strong>{label}:</strong>{' '}
                <WithCalculations text={calc ? annotateStat(calc, value, ctx) : value} />
                {mark(field)}
              </div>
            );
          })}
          {sources.length > 0 && (
            <div className="stat-row inherited-note">
              {INHERITED_MARK} From {sources.map(source => source.name).join(' and ')}
            </div>
          )}
        </div>
      </div>

      <div className="spell-body">
        <div className="spell-description">
          <Markdown remarkPlugins={[remarkGfm]}>{annotateDescription(spell.description, ctx)}</Markdown>
        </div>

        {componentRows.length > 0 && (
          <div className="spell-components-detail">
            {componentRows.map(({ field, label }) => (
              <p key={field}>
                <em>{label}:</em> {spell[field]}
                {mark(field)}
              </p>
            ))}
          </div>
        )}

        <SpellGlossary spell={spell} mode={glossaryMode} />

        {spell.source && (
          <div className="spell-source">
            Source: {spell.source}
          </div>
        )}
      </div>
    </div>
  );
}
