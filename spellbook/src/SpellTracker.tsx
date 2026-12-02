import type { Spell } from './types';
import { groupSpellsByLevel, levelName } from './spellbookLayout';

/**
 * The preparation and casting tracker: each level's spells with room to mark
 * how many are prepared and used. With `onSlotsChange`, the slots per day can
 * be edited on screen; the printout always shows them as text.
 */
export function SpellTracker({
  spells,
  characterClass,
  spellSlots,
  onSlotsChange,
}: {
  spells: Spell[];
  characterClass: string;
  spellSlots?: { [level: number]: number };
  onSlotsChange?: (level: number, value: string) => void;
}) {
  return (
    <div className="spell-summary-page">
      <div className="summary-columns-container">
        {groupSpellsByLevel(spells, characterClass).map(([level, levelSpells]) => {
          const slots = spellSlots?.[level];
          return (
            <div key={level} className="summary-level-group-outer">
              <div className="summary-level-group">
                <div className="summary-level-header">
                  <h3>{levelName(level, characterClass)}</h3>
                  {onSlotsChange ? (
                    <>
                      <div className="spell-slots-input no-print">
                        <label htmlFor={`slots-${level}`}>Slots:</label>
                        <input
                          id={`slots-${level}`}
                          type="number"
                          min="0"
                          value={slots ?? ''}
                          onChange={(e) => onSlotsChange(level, e.target.value)}
                          placeholder="#"
                          className="slots-number-input"
                        />
                      </div>
                      <div className="spell-slots-display print-only">
                        Slots: {slots ?? '___'}
                      </div>
                    </>
                  ) : (
                    <div className="spell-slots-display">Slots: {slots ?? '___'}</div>
                  )}
                </div>
                <div className="summary-spell-list">
                  {levelSpells.map(spell => (
                    <div key={spell.id} className="summary-spell-row">
                      <span className="summary-spell-name">{spell.name}</span>
                      <span className="summary-usage-field" aria-label="Used versus prepared">&nbsp;&nbsp;/&nbsp;&nbsp;</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
