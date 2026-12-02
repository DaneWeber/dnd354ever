import type { GlossaryMode, Spell } from './types';
import type { CasterStats } from './casterMath';
import { SpellCard } from './SpellCard';
import { GlossaryAppendix } from './GlossaryView';

/** The printed spellbook: a note on calculated values, the spell cards, and the glossary appendix. */
export function PrintableSpells({
  spells,
  glossaryMode,
  caster,
}: {
  spells: Spell[];
  glossaryMode: GlossaryMode;
  caster: CasterStats;
}) {
  return (
    <>
      {(caster.casterLevel !== undefined || caster.abilityModifier !== undefined) && (
        <p className="caster-stats-note">
          [Bracketed] values are calculated for
          {caster.casterLevel !== undefined && ` caster level ${caster.casterLevel}`}
          {caster.casterLevel !== undefined && caster.abilityModifier !== undefined && ' and'}
          {caster.abilityModifier !== undefined &&
            ` a casting ability modifier of ${caster.abilityModifier >= 0 ? '+' : ''}${caster.abilityModifier}`}
          .
        </p>
      )}

      <div className="spell-cards-container">
        {spells.map(spell => (
          <SpellCard key={spell.id} spell={spell} glossaryMode={glossaryMode} caster={caster} />
        ))}
      </div>

      {glossaryMode === 'appendix' && <GlossaryAppendix spells={spells} />}
    </>
  );
}
