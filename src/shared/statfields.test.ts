import { describe, expect, it } from 'vitest';
import { formatHitDice, formatSenses, parseHitDice, parseSenses } from './statfields';
import { normalizeLibrary } from './model';
import { encounterBudget } from './rules';
import { seedLibrary } from './seed';

describe('stat field parsing', () => {
  it('keeps hit dice modifiers and nonstandard dice', () => {
    expect(parseHitDice('18d10+36')).toMatchObject({ count: 18, die: 10, extra: '+36' });
    expect(formatHitDice(2, 7, '+3')).toBe('2d7+3');
  });

  it('parses SRD senses and leaves unknown phrases', () => {
    const parsed = parseSenses('blindsight 10 ft., darkvision 60 ft., passive Perception 13');
    expect(parsed.rows).toEqual([
      { name: 'Blindsight', feet: 10 },
      { name: 'Darkvision', feet: 60 },
    ]);
    expect(formatSenses(parsed.rows)).toBe('blindsight 10 ft., darkvision 60 ft.');
    expect(parseSenses('tremorsense 30 ft., blindsight 10 ft. (blind beyond this radius)').leftover).toEqual([
      'blindsight 10 ft. (blind beyond this radius)',
    ]);
  });
});

describe('library compatibility', () => {
  it('defaults missing character current HP to max HP', () => {
    const lib = normalizeLibrary({
      format: 'battle-wizard-library',
      version: 1,
      statBlocks: [],
      encounters: [],
      pcs: [{ id: 'pc-1', name: 'Mira', level: 4, maxHp: 28, ac: 15, dexScore: 12, notes: '' }],
      combats: [],
    });
    expect(lib.pcs[0].currentHp).toBe(28);
    expect(lib.pcs[0].level).toBe(4);
  });

  it('offsets enemy XP with allied creatures', () => {
    const lib = seedLibrary();
    const encounter = lib.encounters[0];
    const without = encounterBudget(encounter, lib.statBlocks, lib.pcs);
    const withAlly = encounterBudget(
      { ...encounter, creatures: [...encounter.creatures, { id: 'ally-1', statBlockId: lib.statBlocks[0].id, count: 1, ally: true }] },
      lib.statBlocks,
      lib.pcs,
    );
    expect(withAlly.allyCount).toBe(1);
    expect(withAlly.allyXp).toBeGreaterThan(0);
    expect(withAlly.adjustedXp).toBeLessThan(without.adjustedXp + withAlly.allyXp);
    expect(withAlly.monsterCount).toBe(without.monsterCount);
  });
});
