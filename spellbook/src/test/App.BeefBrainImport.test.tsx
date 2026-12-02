/**
 * Tests for App Component - importing BeefBrain character sheets
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from './testUtils';
import userEvent from '@testing-library/user-event';
import App from '../App';

const SHEET = `---
character:
  description:
    name: Cade
  abilities:
    intelligence: [20, int: 5]
  spells:
    caster-class: wizard
    caster-level: 12
    key-ability: intelligence
    spells-per-day: {"1": 6}
    spellbook:
      "1": [Magic Missile, Shield]
`;

describe('App Component - BeefBrain import', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates and opens a spellbook from a .bnb.yaml file', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText(/Show.*Manager/i));
    const input = screen
      .getByText(/Import BeefBrain Character/i)
      .querySelector('input') as HTMLInputElement;
    await user.upload(input, new File([SHEET], 'cade.bnb.yaml', { type: 'application/yaml' }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(
        expect.stringContaining('Created "Cade (Wizard)" with 2 spells.')
      );
    });
    expect(screen.getByText('Wizard Spellbook')).toBeInTheDocument();
    expect(screen.getByLabelText('Caster level')).toHaveValue(12);
    expect(screen.getByLabelText('Casting ability modifier')).toHaveValue(5);
    expect(screen.getAllByRole('heading', { name: 'Magic Missile' }).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Slots:', { selector: '#slots-1' })).toHaveValue(6);
  });

  it('reports a file that is not a character sheet', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText(/Show.*Manager/i));
    const input = screen
      .getByText(/Import BeefBrain Character/i)
      .querySelector('input') as HTMLInputElement;
    await user.upload(input, new File(['just: text'], 'notes.yaml', { type: 'application/yaml' }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(expect.stringMatching(/Failed to import notes\.yaml/));
    });
  });
});
