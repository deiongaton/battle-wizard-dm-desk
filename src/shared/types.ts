export const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type AbilityKey = (typeof ABILITY_KEYS)[number];

export const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'] as const;
export type Size = (typeof SIZES)[number];

export const USE_KINDS = ['none', 'day', 'short', 'long', 'recharge', 'custom'] as const;
export type UseKind = (typeof USE_KINDS)[number];

export type Difficulty = 'Trivial' | 'Easy' | 'Medium' | 'Hard' | 'Deadly';

export interface Speeds {
  walk: number;
  fly: number;
  swim: number;
  climb: number;
  burrow: number;
  hover: boolean;
}

export interface LimitedUse {
  kind: UseKind;
  max: number;
  rechargeMin: number;
  rechargeMax: number;
  customLabel: string;
}

export interface Feature {
  id: string;
  name: string;
  text: string;
  use: LimitedUse;
}

export interface SkillEntry {
  id: string;
  name: string;
  modifier: number;
}

export interface InnateGroup {
  id: string;
  maxUses: number;
  each: boolean;
  spells: string;
  customLabel: string;
}

export interface SpellTier {
  id: string;
  level: number;
  slots: number;
  spells: string;
}

export interface InnateCasting {
  enabled: boolean;
  ability: AbilityKey;
  dc: number | null;
  attack: number | null;
  notes: string;
  introOverride: string;
  groups: InnateGroup[];
}

export interface PreparedCasting {
  enabled: boolean;
  ability: AbilityKey;
  casterLevel: number;
  className: string;
  dc: number | null;
  attack: number | null;
  introOverride: string;
  tiers: SpellTier[];
}

export interface Spellcasting {
  innate: InnateCasting;
  prepared: PreparedCasting;
}

export interface StatBlock {
  id: string;
  name: string;
  size: Size;
  type: string;
  alignment: string;
  ac: number;
  acNote: string;
  hp: number;
  hitDice: string;
  speeds: Speeds;
  abilities: Record<AbilityKey, number>;
  saveProficiencies: AbilityKey[];
  saveOverrides: Partial<Record<AbilityKey, number>>;
  skills: SkillEntry[];
  damageVulnerabilities: string;
  damageResistances: string;
  damageImmunities: string;
  conditionImmunities: string;
  senses: string;
  passivePerception: number | null;
  languages: string;
  cr: string;
  xpOverride: number | null;
  profOverride: number | null;
  traits: Feature[];
  actions: Feature[];
  bonusActions: Feature[];
  reactions: Feature[];
  legendaryActions: Feature[];
  legendaryActionCount: number;
  legendaryResistance: number;
  lairActions: Feature[];
  lairIntro: string;
  spellcasting: Spellcasting;
  /** Data URL portrait for a custom creature. Official catalog entries leave this empty. */
  image: string | null;
  /** Portrait focal point, 0–100, used as object-position. */
  imageFocus?: { x: number; y: number };
  createdAt: string;
  updatedAt: string;
}

export interface PlayerCharacter {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  currentHp: number;
  ac: number;
  dexScore: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EncounterCreature {
  id: string;
  statBlockId: string;
  count: number;
  /** Friendly creature fighting with the party. Omitted or false means an enemy. */
  ally?: boolean;
}

export interface Encounter {
  id: string;
  name: string;
  creatures: EncounterCreature[];
  pcIds: string[];
  partyLevel: number;
  partySizeOverride: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EffectNote {
  id: string;
  text: string;
}

export interface CreatureState {
  instanceId: string;
  statBlockId: string;
  displayName: string;
  ally?: boolean;
  initiative: number | null;
  currentHp: number;
  currentAc: number;
  currentSpeeds: Speeds;
  currentAbilities: Record<AbilityKey, number>;
  featureSpent: Record<string, number>;
  legendarySpent: number;
  legendaryResistanceSpent: number;
  innateSpent: Record<string, number>;
  slotsSpent: Record<string, number>;
  effects: EffectNote[];
}

export interface PcState {
  instanceId: string;
  pcId: string | null;
  name: string;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  ac: number;
  modifiedAc: number;
  dexScore: number;
  initiative: number | null;
  effects: EffectNote[];
}

export interface Combat {
  id: string;
  name: string;
  encounterId: string | null;
  round: number;
  /** False until Begin is pressed. Previous from the first turn of round 1 returns here. */
  started: boolean;
  order: string[];
  activeId: string | null;
  viewId: string | null;
  creatures: CreatureState[];
  pcs: PcState[];
  snapshots: Record<string, StatBlock>;
  createdAt: string;
  updatedAt: string;
}

export interface DmPanel {
  id: string;
  title: string;
  body: string;
  builtin: boolean;
  hidden: boolean;
}

export interface DmScreen {
  panels: DmPanel[];
}

export interface LibraryFile {
  version: 1;
  statBlocks: StatBlock[];
  encounters: Encounter[];
  pcs: PlayerCharacter[];
  combats: Combat[];
  dmScreen?: DmScreen;
}

export interface SessionFile {
  view: 'library' | 'stat' | 'encounter' | 'pc' | 'combat';
  id?: string;
  mode?: 'view' | 'edit';
  section?: 'statBlocks' | 'encounters' | 'pcs' | 'combats';
}

export const ABILITY_NAME: Record<AbilityKey, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

export const ABILITY_SHORT: Record<AbilityKey, string> = {
  str: 'Str',
  dex: 'Dex',
  con: 'Con',
  int: 'Int',
  wis: 'Wis',
  cha: 'Cha',
};

export const SKILL_ABILITIES: { name: string; ability: AbilityKey }[] = [
  { name: 'Athletics', ability: 'str' },
  { name: 'Acrobatics', ability: 'dex' },
  { name: 'Sleight of Hand', ability: 'dex' },
  { name: 'Stealth', ability: 'dex' },
  { name: 'Arcana', ability: 'int' },
  { name: 'History', ability: 'int' },
  { name: 'Investigation', ability: 'int' },
  { name: 'Nature', ability: 'int' },
  { name: 'Religion', ability: 'int' },
  { name: 'Animal Handling', ability: 'wis' },
  { name: 'Insight', ability: 'wis' },
  { name: 'Medicine', ability: 'wis' },
  { name: 'Perception', ability: 'wis' },
  { name: 'Survival', ability: 'wis' },
  { name: 'Deception', ability: 'cha' },
  { name: 'Intimidation', ability: 'cha' },
  { name: 'Performance', ability: 'cha' },
  { name: 'Persuasion', ability: 'cha' },
];
