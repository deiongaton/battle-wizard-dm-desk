import { describe, expect, it } from 'vitest';
import { mergeLibrary, normalizeLibrary, numberedCopyName, parseCreatureFile } from './model';
import { defaultDmScreen } from './srd';
import { goblinStat, seedLibrary } from './seed';

describe('creature files and the DM screen', () => {
  it('numbers a creature when the name is already in the library', () => {
    expect(numberedCopyName(['Goblin'], 'Goblin')).toBe('Goblin (2)');
    expect(numberedCopyName(['Goblin', 'Goblin (2)'], 'Goblin')).toBe('Goblin (3)');
    expect(numberedCopyName(['Mage'], 'Goblin')).toBe('Goblin');
  });

  it('reads one creature and refuses a whole library', () => {
    const stat = parseCreatureFile(goblinStat());
    expect(stat.name).toBe('Goblin');
    expect(parseCreatureFile({ creature: { name: 'Wolf' } }).name).toBe('Wolf');
    expect(() => parseCreatureFile(seedLibrary())).toThrow(/Import Library/);
    expect(() => parseCreatureFile({ note: 'no name' })).toThrow(/name/);
  });

  it('keeps custom DM screen text and fills in missing built-in panels', () => {
    const library = normalizeLibrary({
      version: 1,
      statBlocks: [],
      encounters: [],
      pcs: [],
      combats: [],
      dmScreen: {
        panels: [{ id: 'srd-cover', title: 'My cover', body: 'edited cover', builtin: true, hidden: true }, { id: 'house', title: 'Table ruling', body: '- Be kind.', builtin: false, hidden: false }],
      },
    });
    const ids = library.dmScreen?.panels.map((panel) => panel.id) ?? [];
    expect(ids[0]).toBe('srd-cover');
    expect(library.dmScreen?.panels[0]).toMatchObject({ title: 'My cover', body: 'edited cover', hidden: true });
    expect(ids).toContain('house');
    expect(ids).toContain('srd-conditions');
    expect(library.dmScreen?.panels.length).toBe(defaultDmScreen().panels.length + 1);
  });

  it('keeps the incoming DM screen when libraries merge', () => {
    const current = seedLibrary();
    const incoming = normalizeLibrary({
      ...seedLibrary(),
      dmScreen: { panels: [{ id: 'srd-actions', title: 'Actions', body: 'shorter', builtin: true, hidden: false }] },
    });
    const merged = mergeLibrary(current, incoming);
    expect(merged.dmScreen?.panels[0].body).toBe('shorter');
    expect(mergeLibrary(incoming, { ...current, dmScreen: undefined }).dmScreen?.panels[0].body).toBe('shorter');
  });
});
