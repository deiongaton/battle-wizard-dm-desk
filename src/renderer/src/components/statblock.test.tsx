import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mageStat } from '../../../shared/seed';
import { StatBlockView } from './StatBlockView';

describe('stat block', () => {
  it('renders the mage with slot boxes, innate uses, and current values', () => {
    render(<StatBlockView stat={mageStat()} />);
    expect(screen.getByRole('heading', { name: 'Mage' })).toBeTruthy();
    expect(screen.getByText(/9th-level spellcaster/)).toBeTruthy();
    expect(screen.getByLabelText('Current hit points')).toBeTruthy();
    expect(screen.getByLabelText('Current armor class')).toBeTruthy();
    expect(screen.getByLabelText('Current walk speed')).toBeTruthy();
    expect(screen.getByLabelText('Current Strength')).toBeTruthy();
    const firstLevel = screen.getAllByRole('button', { name: /1st level \(4 slots\), box/ });
    expect(firstLevel).toHaveLength(4);
    expect(screen.getAllByRole('button', { name: /3\/Day, box/ })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /1\/Day each misty step, box/ })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Contingency \(1\/Day\), box/ })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Arcane Pulse \(Recharge 5–6\), box/ })).toHaveLength(1);
    fireEvent.click(firstLevel[0]);
    expect(firstLevel[0].getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('Current hit points'), { target: { value: '22', valueAsNumber: 22 } });
    expect((screen.getByLabelText('Current hit points') as HTMLInputElement).value).toBe('22');
  });
});
