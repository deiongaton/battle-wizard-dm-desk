import type { Combat, Encounter, LibraryFile, PlayerCharacter, StatBlock } from './types';
import {
  createCombatFromEncounter,
  createEncounter,
  createPc,
  createStatBlock,
  dayUse,
  makeFeature,
  rechargeUse,
  sortCombatOrder,
} from './model';
import type { InnateGroup, SpellTier, Spellcasting } from './types';

const STAMP = '2026-01-01T00:00:00.000Z';

function innate(id: string, maxUses: number, spells: string, each = false): InnateGroup {
  return { id, maxUses, each, spells, customLabel: '' };
}

function tier(id: string, level: number, slots: number, spells: string): SpellTier {
  return { id, level, slots, spells };
}

export function goblinStat(): StatBlock {
  return createStatBlock({
    id: 'seed-goblin',
    name: 'Goblin',
    size: 'Small',
    type: 'humanoid (goblinoid)',
    alignment: 'neutral evil',
    ac: 15,
    acNote: 'leather armor, shield',
    hp: 7,
    hitDice: '2d6',
    speeds: { walk: 30, fly: 0, swim: 0, climb: 0, burrow: 0, hover: false },
    abilities: { str: 8, dex: 14, con: 10, int: 10, wis: 8, cha: 8 },
    skills: [{ id: 'seed-goblin-stealth', name: 'Stealth', modifier: 6 }],
    senses: 'darkvision 60 ft.',
    languages: 'Common, Goblin',
    cr: '1/4',
    traits: [
      makeFeature(
        'seed-goblin-nimble',
        'Nimble Escape',
        'The goblin can take the Disengage or Hide action as a bonus action on each of its turns.',
      ),
    ],
    actions: [
      makeFeature(
        'seed-goblin-scimitar',
        'Scimitar',
        'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) slashing damage.',
      ),
      makeFeature(
        'seed-goblin-shortbow',
        'Shortbow',
        'Ranged Weapon Attack: +4 to hit, range 80/320 ft., one target. Hit: 5 (1d6 + 2) piercing damage.',
      ),
    ],
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

function mageSpellcasting(): Spellcasting {
  return {
    innate: {
      enabled: true,
      ability: 'int',
      dc: 14,
      attack: null,
      notes: 'It can innately cast the following spells, requiring no material components:',
      introOverride: '',
      groups: [
        innate('seed-mage-inn-will', 0, 'prestidigitation'),
        innate('seed-mage-inn-3', 3, 'shield'),
        innate('seed-mage-inn-1', 1, 'misty step, detect magic', true),
      ],
    },
    prepared: {
      enabled: true,
      ability: 'int',
      casterLevel: 9,
      className: 'wizard',
      dc: 14,
      attack: 6,
      introOverride: '',
      tiers: [
        tier('seed-mage-cantrip', 0, 0, 'fire bolt, light, mage hand, prestidigitation'),
        tier('seed-mage-l1', 1, 4, 'detect magic, mage armor, magic missile, shield'),
        tier('seed-mage-l2', 2, 3, 'misty step, suggestion'),
        tier('seed-mage-l3', 3, 3, 'counterspell, fireball, fly'),
        tier('seed-mage-l4', 4, 3, 'greater invisibility, ice storm'),
        tier('seed-mage-l5', 5, 1, 'cone of cold'),
      ],
    },
  };
}

export function mageStat(): StatBlock {
  return createStatBlock({
    id: 'seed-mage',
    name: 'Mage',
    size: 'Medium',
    type: 'humanoid (any race)',
    alignment: 'any alignment',
    ac: 12,
    acNote: '15 with mage armor',
    hp: 40,
    hitDice: '9d8',
    speeds: { walk: 30, fly: 0, swim: 0, climb: 0, burrow: 0, hover: false },
    abilities: { str: 9, dex: 14, con: 11, int: 17, wis: 12, cha: 11 },
    saveProficiencies: ['int', 'wis'],
    skills: [
      { id: 'seed-mage-arcana', name: 'Arcana', modifier: 6 },
      { id: 'seed-mage-history', name: 'History', modifier: 6 },
    ],
    languages: 'any four languages',
    cr: '6',
    spellcasting: mageSpellcasting(),
    traits: [
      makeFeature(
        'seed-mage-contingency',
        'Contingency',
        'When the mage would drop to 0 hit points, it can drop to 1 hit point instead. The first attack roll against it before the start of its next turn has disadvantage.',
        dayUse(1),
      ),
    ],
    actions: [
      makeFeature(
        'seed-mage-pulse',
        'Arcane Pulse',
        'Each creature within 10 feet of the mage must succeed on a DC 14 Constitution saving throw or take 7 (2d6) force damage and be pushed 10 feet away from the mage.',
        rechargeUse(5, 6),
      ),
      makeFeature(
        'seed-mage-dagger',
        'Dagger',
        'Melee or Ranged Weapon Attack: +5 to hit, reach 5 ft. or range 20/60 ft., one target. Hit: 4 (1d4 + 2) piercing damage.',
      ),
    ],
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

export function seraphine(): PlayerCharacter {
  return createPc({
    id: 'seed-pc-seraphine',
    name: 'Seraphine Vale',
    level: 3,
    maxHp: 36,
    ac: 16,
    dexScore: 14,
    notes: 'Cleric. Party healer.',
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

export function calder(): PlayerCharacter {
  return createPc({
    id: 'seed-pc-calder',
    name: 'Calder Voss',
    level: 3,
    maxHp: 44,
    ac: 18,
    dexScore: 12,
    notes: 'Fighter. Holds the front.',
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

export function ambushEncounter(): Encounter {
  return createEncounter({
    id: 'seed-enc-ambush',
    name: 'Roadside Ambush',
    creatures: [{ id: 'seed-ambush-goblins', statBlockId: 'seed-goblin', count: 6 }],
    pcIds: ['seed-pc-seraphine', 'seed-pc-calder'],
    partyLevel: 3,
    notes: 'Six goblins rush the road at dusk. A sample party of two is already attached.',
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

export function studyEncounter(): Encounter {
  return createEncounter({
    id: 'seed-enc-study',
    name: "Mage's Study",
    creatures: [{ id: 'seed-study-mage', statBlockId: 'seed-mage', count: 1 }],
    pcIds: ['seed-pc-seraphine', 'seed-pc-calder'],
    partyLevel: 5,
    notes: 'The mage has spell slots, innate castings, a 1/Day trait, and a recharge action.',
    createdAt: STAMP,
    updatedAt: STAMP,
  });
}

export function sampleCombat(lib: LibraryFile): Combat {
  const encounter = lib.encounters.find((entry) => entry.id === 'seed-enc-study');
  if (!encounter) throw new Error('Sample encounter is missing.');
  let combat = createCombatFromEncounter(lib, encounter, "Sample: Mage's Study");
  combat = {
    ...combat,
    id: 'seed-combat-study',
    round: 2,
    started: true,
    createdAt: STAMP,
    updatedAt: STAMP,
    creatures: combat.creatures.map((creature) => {
      if (creature.statBlockId !== 'seed-mage') return creature;
      return {
        ...creature,
        initiative: 15,
        currentHp: 28,
        slotsSpent: { 'seed-mage-l3': 1 },
        innateSpent: { 'seed-mage-inn-3': 1 },
        effects: [{ id: 'seed-effect-fly', text: 'Concentrating on fly' }],
      };
    }),
    pcs: combat.pcs.map((pc) => {
      if (pc.pcId === 'seed-pc-seraphine') {
        return { ...pc, initiative: 18, currentHp: 30, effects: [{ id: 'seed-effect-bless', text: 'Concentrating on bless' }] };
      }
      if (pc.pcId === 'seed-pc-calder') return { ...pc, initiative: 11 };
      return pc;
    }),
  };
  combat = sortCombatOrder(combat);
  const mage = combat.creatures.find((creature) => creature.statBlockId === 'seed-mage');
  combat.activeId = mage?.instanceId ?? combat.order[0] ?? null;
  return combat;
}

export function seedLibrary(): LibraryFile {
  const lib: LibraryFile = {
    version: 1,
    statBlocks: [goblinStat(), mageStat()],
    pcs: [seraphine(), calder()],
    encounters: [ambushEncounter(), studyEncounter()],
    combats: [],
  };
  lib.combats = [sampleCombat(lib)];
  return lib;
}
