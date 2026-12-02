/**
 * Tests for App Component - caster level and ability modifier calculations
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from './testUtils';
import userEvent from '@testing-library/user-event';
import App from '../App';
import type { SavedSpellbook } from '../types';

const seedSpellbook = (overrides: Partial<SavedSpellbook> = {}) => {
  const book: SavedSpellbook = {
    id: 'sb-test',
    name: 'Caster Book',
    characterClass: 'Wizard',
    selectedSpells: ['rainbow-pattern'],
    printOptions: { glossary: 'off' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
  localStorage.setItem(
    'dnd-spellbooks',
    JSON.stringify({ spellbooks: [book], currentSpellbookId: book.id })
  );
};

const statRow = (label: string) => {
  const card = document.querySelector('.spell-card') as HTMLElement;
  const row = within(card).getByText(`${label}:`).closest('.stat-row') as HTMLElement;
  return row.textContent;
};

const stored = () => JSON.parse(localStorage.getItem('dnd-spellbooks')!).spellbooks[0];

describe('App Component - Caster Stats', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows calculated values for a 13th-level wizard with +4 Intelligence', () => {
    seedSpellbook({ casterLevel: 13, castingAbilityModifier: 4 });
    render(<App />);

    expect(statRow('Range')).toBe('Range: Medium (100 ft. + 10 ft./level) [230]');
    expect(statRow('Duration')).toBe('Duration: Concentration +1 round/ level [13] (D)');
    expect(statRow('Saving Throw')).toBe('Saving Throw: Will negates [18]');
    expect(screen.getByText(/calculated for caster level 13 and a casting ability modifier of \+4/)).toBeInTheDocument();
  });

  it('shows the rules text unchanged when caster stats are not set', () => {
    seedSpellbook();
    render(<App />);

    expect(statRow('Range')).toBe('Range: Medium (100 ft. + 10 ft./level)');
    expect(statRow('Saving Throw')).toBe('Saving Throw: Will negates');
    expect(screen.queryByText(/values are calculated/)).not.toBeInTheDocument();
  });

  it('saves caster stats with the spellbook', async () => {
    const user = userEvent.setup();
    seedSpellbook();
    render(<App />);

    await user.type(screen.getByLabelText('Caster level'), '13');
    await user.type(screen.getByLabelText('Casting ability modifier'), '4');

    expect(stored().casterLevel).toBe(13);
    expect(stored().castingAbilityModifier).toBe(4);
    expect(statRow('Range')).toBe('Range: Medium (100 ft. + 10 ft./level) [230]');

    await user.clear(screen.getByLabelText('Caster level'));
    expect(stored().casterLevel).toBeUndefined();
    expect(statRow('Range')).toBe('Range: Medium (100 ft. + 10 ft./level)');
  });

  it('fills a "functions like" spell from its base spell', () => {
    seedSpellbook({ selectedSpells: ['summon-monster-ii'], casterLevel: 13 });
    render(<App />);

    expect(statRow('Range')).toBe('Range: Close (25 ft. + 5 ft./2 levels) [55]†');
    expect(statRow('Duration')).toBe('Duration: 1 round/level [13] (D)†');
    expect(screen.getByText('† From Summon Monster I')).toBeInTheDocument();
  });
});
