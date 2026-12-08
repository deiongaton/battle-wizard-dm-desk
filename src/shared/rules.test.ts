import { describe, expect, it } from 'vitest';
import {
  advanceTurn,
  blankCreatureState,
  createCombatFromEncounter,
  duplicateCombat,
  normalizeLibrary,
  resetUses,
  sortCombatOrder,
} from './model';
import {
  abilityMod,
  adjustedPassiveScore,
  adjustedSave,
  adjustedSkill,
  adjustedSpellNumber,
  columnLabel,
  encounterBudget,
  formatCombatTime,
  formatMod,
  profFromCrValue,
  xpForCr,
} from './rules';
import { goblinStat, mageStat, seedLibrary } from './seed';

describe('rules', () => {
  it('formats modifiers, time, challenge, and proficiency', () => {
    expect(abilityMod(14)).toBe(2);
    expect(abilityMod(8)).toBe(-1);
    expect(abilityMod(10)).toBe(0);
    expect(formatMod(-1)).toBe('−1');
    expect(formatCombatTime(1)).toBe('6 sec');
    expect(formatCombatTime(12)).toBe('1 min 12 sec');
    expect(formatCombatTime(600)).toBe('1 hr');
    expect(xpForCr('1/4')).toBe(50);
    expect(xpForCr('6')).toBe(2300);
    expect(profFromCrValue(0.25)).toBe(2);
    expect(profFromCrValue(6)).toBe(3);
  });

  it('rates the seeded encounters', () => {
    const lib = seedLibrary();
    const ambush = lib.encounters.find((entry) => entry.id === 'seed-enc-ambush');
    const study = lib.encounters.find((entry) => entry.id === 'seed-enc-study');
    if (!ambush || !study) throw new Error('missing encounters');
    const ambushBudget = encounterBudget(ambush, lib.statBlocks, lib.pcs);
    const studyBudget = encounterBudget(study, lib.statBlocks, lib.pcs);
    expect(ambushBudget.rawXp).toBe(300);
    expect(ambushBudget.multiplier).toBe(2.5);
    expect(ambushBudget.adjustedXp).toBe(750);
    expect(ambushBudget.difficulty).toBe('Hard');
    expect(studyBudget.rawXp).toBe(2300);
    expect(studyBudget.multiplier).toBe(1.5);
    expect(studyBudget.difficulty).toBe('Deadly');
  });

  it('gives each creature its own combat state and leaves the template alone', () => {
    const lib = seedLibrary();
    const encounter = lib.encounters.find((entry) => entry.id === 'seed-enc-ambush');
    if (!encounter) throw new Error('missing ambush');
    const combat = createCombatFromEncounter(lib, encounter);
    expect(combat.creatures.map((creature) => creature.displayName)).toEqual([
      'Goblin A',
      'Goblin B',
      'Goblin C',
      'Goblin D',
      'Goblin E',
      'Goblin F',
    ]);
    combat.creatures[0].currentHp = 1;
    combat.creatures[0].featureSpent['seed-goblin-nimble'] = 1;
    expect(combat.creatures[1].currentHp).toBe(7);
    expect(combat.creatures[1].featureSpent['seed-goblin-nimble']).toBeUndefined();
    expect(lib.statBlocks.find((stat) => stat.id === 'seed-goblin')?.hp).toBe(7);
  });

  it('sorts by initiative then Dexterity and advances the round', () => {
    const goblin = goblinStat();
    const mage = mageStat();
    const fast = blankCreatureState(goblin, 'Goblin 1', 'g1');
    const tiedLowDex = blankCreatureState(mage, 'Mage', 'm1');
    const tiedHighDex = blankCreatureState(goblin, 'Goblin 2', 'g2');
    fast.initiative = 12;
    tiedLowDex.initiative = 18;
    tiedLowDex.currentAbilities = { ...tiedLowDex.currentAbilities, dex: 10 };
    tiedHighDex.initiative = 18;
    tiedHighDex.legendarySpent = 2;
    const combat = sortCombatOrder({
      id: 'c',
      name: 'c',
      encounterId: null,
      round: 1,
      order: [fast.instanceId, tiedLowDex.instanceId, tiedHighDex.instanceId],
      started: false,
      activeId: null,
      viewId: 'g1',
      creatures: [fast, tiedLowDex, tiedHighDex],
      pcs: [],
      snapshots: {},
      createdAt: '',
      updatedAt: '',
    });
    expect(combat.order).toEqual(['g2', 'm1', 'g1']);
    const started = advanceTurn(combat, 1);
    expect(started.started).toBe(true);
    expect(started.activeId).toBe('g2');
    expect(started.round).toBe(1);
    expect(started.viewId).toBeNull();
    expect(started.creatures.find((creature) => creature.instanceId === 'g2')?.legendarySpent).toBe(0);
    const wrapped = advanceTurn(advanceTurn(advanceTurn(started, 1), 1), 1);
    expect(wrapped.activeId).toBe('g2');
    expect(wrapped.round).toBe(2);
    const rewound = advanceTurn(started, -1);
    expect(rewound.started).toBe(false);
    expect(rewound.activeId).toBeNull();
    expect(rewound.round).toBe(0);
  });

  it('duplicates a combat without sharing instance ids', () => {
    const lib = seedLibrary();
    const original = lib.combats[0];
    const copy = duplicateCombat(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.creatures[0].instanceId).not.toBe(original.creatures[0].instanceId);
    expect(copy.order).not.toEqual(original.order);
    copy.creatures[0].currentHp = 1;
    expect(original.creatures[0].currentHp).not.toBe(1);
  });

  it('resets uses without restoring hit points', () => {
    const creature = blankCreatureState(mageStat(), 'Mage', 'm');
    creature.currentHp = 12;
    creature.slotsSpent['seed-mage-l1'] = 2;
    creature.legendaryResistanceSpent = 1;
    const reset = resetUses(creature);
    expect(reset.currentHp).toBe(12);
    expect(reset.slotsSpent).toEqual({});
    expect(reset.legendaryResistanceSpent).toBe(0);
  });

  it('labels duplicates with letters and continues past Z', () => {
    expect(columnLabel(1)).toBe('A');
    expect(columnLabel(26)).toBe('Z');
    expect(columnLabel(27)).toBe('AA');
    expect(columnLabel(28)).toBe('AB');
  });

  it('recalculates saves, skills, passive Perception, and spell numbers from current scores', () => {
    const mage = mageStat();
    const weakened = { ...mage.abilities, str: 8, dex: 8, int: 13, wis: 8 };
    expect(adjustedSave(mage, 'int', weakened)).toEqual({ original: 6, current: 4 });
    expect(adjustedSave(mage, 'wis', weakened)).toEqual({ original: 4, current: 2 });
    expect(adjustedSkill(mage, mage.skills[0], weakened)).toEqual({ original: 6, current: 4 });
    expect(adjustedPassiveScore(mage, weakened)).toEqual({ original: 11, current: 9 });
    expect(adjustedSpellNumber(mage, 'int', mage.spellcasting.prepared.dc, weakened)).toEqual({ original: 14, current: 12 });
    expect(adjustedSpellNumber(mage, 'int', mage.spellcasting.prepared.attack, weakened)).toEqual({ original: 6, current: 4 });
    const goblin = goblinStat();
    const clumsy = { ...goblin.abilities, dex: 8 };
    expect(adjustedSkill(goblin, goblin.skills[0], clumsy)).toEqual({ original: 6, current: 3 });
  });

  it('sums encounter thresholds from each character level', () => {
    const lib = seedLibrary();
    const ambush = lib.encounters.find((entry) => entry.id === 'seed-enc-ambush');
    if (!ambush) throw new Error('missing ambush');
    const mixed = encounterBudget(
      ambush,
      lib.statBlocks,
      lib.pcs.map((pc, index) => ({ ...pc, level: index === 0 ? 1 : 5 })),
    );
    expect(mixed.characterLevels).toEqual([
      { name: 'Seraphine Vale', level: 1 },
      { name: 'Calder Voss', level: 5 },
    ]);
    expect(mixed.thresholds).toEqual({ easy: 275, medium: 550, hard: 825, deadly: 1200 });
    expect(mixed.partySize).toBe(2);
  });

  it('migrates a plain PC condition string into effect items', () => {
    const lib = normalizeLibrary({
      statBlocks: [],
      encounters: [],
      pcs: [],
      combats: [
        {
          id: 'c',
          name: 'Fight',
          round: 1,
          order: ['p'],
          pcs: [{ instanceId: 'p', name: 'Aria', conditions: 'Prone\nConcentrating on bless' }],
          creatures: [],
          snapshots: {},
        },
      ],
    });
    expect(lib.combats[0].pcs[0].effects.map((effect) => effect.text)).toEqual(['Prone', 'Concentrating on bless']);
  });

  it('normalizes a partial library and rejects garbage', () => {
    const lib = normalizeLibrary({
      statBlocks: [{ name: 'Skeleton' }],
      encounters: [],
      pcs: [],
      combats: [],
    });
    expect(lib.statBlocks[0].name).toBe('Skeleton');
    expect(lib.statBlocks[0].abilities.dex).toBe(10);
    expect(() => normalizeLibrary({ hello: 'no' })).toThrow(/Battle Wizard/);
  });
});
