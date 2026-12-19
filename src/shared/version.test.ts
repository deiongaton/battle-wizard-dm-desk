import { describe, expect, it } from 'vitest';
import { compareVersions, notesSummary } from './version';

describe('version compare', () => {
  it('orders release tags', () => {
    expect(compareVersions('1.5.0', '1.4.0')).toBe(1);
    expect(compareVersions('v1.5.0', '1.5.0')).toBe(0);
    expect(compareVersions('1.4.9', '1.5.0')).toBe(-1);
  });

  it('shortens release notes', () => {
    expect(notesSummary('## Battle Wizard\n\n**Bold** note')).toBe('Battle Wizard\n\nBold note');
  });
});
