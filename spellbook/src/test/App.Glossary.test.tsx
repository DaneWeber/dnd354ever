/**
 * Tests for App Component - Rules glossary in the printable spellbook
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from './testUtils';
import userEvent from '@testing-library/user-event';
import App from '../App';
import type { SavedSpellbook } from '../types';

const seedSpellbook = (overrides: Partial<SavedSpellbook> = {}) => {
  const book: SavedSpellbook = {
    id: 'sb-test',
    name: 'Glossary Book',
    characterClass: 'Wizard',
    selectedSpells: ['stinking-cloud'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
  localStorage.setItem(
    'dnd-spellbooks',
    JSON.stringify({ spellbooks: [book], currentSpellbookId: book.id })
  );
};

const storedPrintOptions = () =>
  JSON.parse(localStorage.getItem('dnd-spellbooks')!).spellbooks[0].printOptions;

describe('App Component - Rules Glossary', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows condition definitions under the spell by default', () => {
    seedSpellbook();
    render(<App />);

    expect(screen.getByText(/Experiencing stomach distress/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Glossary' })).not.toBeInTheDocument();
  });

  it('moves definitions to an appendix and saves the choice', async () => {
    const user = userEvent.setup();
    seedSpellbook();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Glossary at end' }));

    expect(screen.getByText('See glossary: Nauseated')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Glossary' })).toBeInTheDocument();
    expect(screen.getAllByText(/Experiencing stomach distress/)).toHaveLength(1);
    expect(screen.getByText('Used by: Stinking Cloud')).toBeInTheDocument();
    expect(storedPrintOptions()).toEqual({ glossary: 'appendix' });
  });

  it('hides definitions when turned off', async () => {
    const user = userEvent.setup();
    seedSpellbook();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Off' }));

    expect(screen.queryByText(/Experiencing stomach distress/)).not.toBeInTheDocument();
    expect(screen.queryByText(/See glossary/)).not.toBeInTheDocument();
  });

  it('restores a saved choice', () => {
    seedSpellbook({ printOptions: { glossary: 'off' } });
    render(<App />);

    expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText(/Experiencing stomach distress/)).not.toBeInTheDocument();
  });
});
