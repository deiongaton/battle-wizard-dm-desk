import {
  ABILITY_NAME,
  SKILL_ABILITIES,
  type AbilityKey,
  type Difficulty,
  type Encounter,
  type InnateGroup,
  type LimitedUse,
  type PlayerCharacter,
  type SkillEntry,
  type Speeds,
  type SpellTier,
  type StatBlock,
} from './types';

export const CR_TABLE: { cr: string; value: number; xp: number }[] = [
  { cr: '0', value: 0, xp: 10 },
  { cr: '1/8', value: 0.125, xp: 25 },
  { cr: '1/4', value: 0.25, xp: 50 },
  { cr: '1/2', value: 0.5, xp: 100 },
  { cr: '1', value: 1, xp: 200 },
  { cr: '2', value: 2, xp: 450 },
  { cr: '3', value: 3, xp: 700 },
  { cr: '4', value: 4, xp: 1100 },
  { cr: '5', value: 5, xp: 1800 },
  { cr: '6', value: 6, xp: 2300 },
  { cr: '7', value: 7, xp: 2900 },
  { cr: '8', value: 8, xp: 3900 },
  { cr: '9', value: 9, xp: 5000 },
  { cr: '10', value: 10, xp: 5900 },
  { cr: '11', value: 11, xp: 7200 },
  { cr: '12', value: 12, xp: 8400 },
  { cr: '13', value: 13, xp: 10000 },
  { cr: '14', value: 14, xp: 11500 },
  { cr: '15', value: 15, xp: 13000 },
  { cr: '16', value: 16, xp: 15000 },
  { cr: '17', value: 17, xp: 18000 },
  { cr: '18', value: 18, xp: 20000 },
  { cr: '19', value: 19, xp: 22000 },
  { cr: '20', value: 20, xp: 25000 },
  { cr: '21', value: 21, xp: 33000 },
  { cr: '22', value: 22, xp: 41000 },
  { cr: '23', value: 23, xp: 50000 },
  { cr: '24', value: 24, xp: 62000 },
  { cr: '25', value: 25, xp: 75000 },
  { cr: '26', value: 26, xp: 90000 },
  { cr: '27', value: 27, xp: 105000 },
  { cr: '28', value: 28, xp: 120000 },
  { cr: '29', value: 29, xp: 135000 },
  { cr: '30', value: 30, xp: 155000 },
];

/** Easy, medium, hard, deadly XP thresholds for one character. */
const THRESHOLDS: Record<number, [number, number, number, number]> = {
  1: [25, 50, 75, 100],
  2: [50, 100, 150, 200],
  3: [75, 150, 225, 400],
  4: [125, 250, 375, 500],
  5: [250, 500, 750, 1100],
  6: [300, 600, 900, 1400],
  7: [350, 750, 1100, 1700],
  8: [450, 900, 1400, 2100],
  9: [550, 1100, 1600, 2400],
  10: [600, 1200, 1900, 2800],
  11: [800, 1600, 2400, 3600],
  12: [1000, 2000, 3000, 4500],
  13: [1100, 2200, 3400, 5100],
  14: [1250, 2500, 3800, 5700],
  15: [1400, 2800, 4300, 6400],
  16: [1600, 3200, 4800, 7200],
  17: [2000, 3900, 5900, 8800],
  18: [2100, 4200, 6300, 9500],
  19: [2400, 4900, 7300, 10900],
  20: [2800, 5700, 8500, 12700],
};

export function abilityMod(score: number): number {
  return Math.floor((Math.trunc(score) - 10) / 2);
}

export function formatMod(n: number): string {
  const value = Math.trunc(n);
  if (value >= 0) return `+${value}`;
  return `−${Math.abs(value)}`;
}

export function formatXp(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function ordinal(n: number): string {
  const value = Math.trunc(n);
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${value}th`;
  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}

export function parseCr(cr: string): number | null {
  const trimmed = cr.trim();
  const known = CR_TABLE.find((entry) => entry.cr === trimmed);
  if (known) return known.value;
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0) return numeric;
  return null;
}

export function xpForCr(cr: string): number | null {
  const known = CR_TABLE.find((entry) => entry.cr === cr.trim());
  return known ? known.xp : null;
}

export function profFromCrValue(cr: number): number {
  if (cr < 5) return 2;
  if (cr < 9) return 3;
  if (cr < 13) return 4;
  if (cr < 17) return 5;
  if (cr < 21) return 6;
  if (cr < 25) return 7;
  if (cr < 29) return 8;
  return 9;
}

export function statXp(stat: StatBlock): number {
  if (stat.xpOverride != null) return stat.xpOverride;
  return xpForCr(stat.cr) ?? 0;
}

export function statProficiency(stat: StatBlock): number {
  if (stat.profOverride != null) return stat.profOverride;
  const cr = parseCr(stat.cr);
  return profFromCrValue(cr ?? 0);
}

export function formatCombatTime(round: number): string {
  const total = Math.max(0, Math.floor(round)) * 6;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} hr`);
  if (minutes) parts.push(`${minutes} min`);
  if (seconds || parts.length === 0) parts.push(`${seconds} sec`);
  return parts.join(' ');
}

export function formatSpeedLine(speeds: Speeds): string {
  const parts = [`${speeds.walk} ft.`];
  if (speeds.fly > 0) parts.push(`fly ${speeds.fly} ft.${speeds.hover ? ' (hover)' : ''}`);
  else if (speeds.hover) parts.push('hover');
  if (speeds.swim > 0) parts.push(`swim ${speeds.swim} ft.`);
  if (speeds.climb > 0) parts.push(`climb ${speeds.climb} ft.`);
  if (speeds.burrow > 0) parts.push(`burrow ${speeds.burrow} ft.`);
  return parts.join(', ');
}

export function useLabel(use: LimitedUse): string {
  if (use.kind === 'none' || use.max <= 0) return '';
  if (use.kind === 'day') return use.max === 1 ? '1/Day' : `${use.max}/Day`;
  if (use.kind === 'short') return use.max === 1 ? '1/Short Rest' : `${use.max}/Short Rest`;
  if (use.kind === 'long') return use.max === 1 ? '1/Long Rest' : `${use.max}/Long Rest`;
  if (use.kind === 'recharge') return `Recharge ${use.rechargeMin}–${use.rechargeMax}`;
  return use.customLabel.trim() || `${use.max} uses`;
}

export function featureHeading(feature: { name: string; use: LimitedUse }): string {
  const name = feature.name.trim() || 'Feature';
  const label = useLabel(feature.use);
  if (!label) return name;
  if (name.toLowerCase().includes(label.toLowerCase())) return name;
  return `${name} (${label})`;
}

export function passivePerception(stat: StatBlock): number {
  if (stat.passivePerception != null) return stat.passivePerception;
  const perception = stat.skills.find((skill) => skill.name.trim().toLowerCase() === 'perception');
  if (perception) return 10 + perception.modifier;
  return 10 + abilityMod(stat.abilities.wis);
}

export function sensesLine(stat: StatBlock): string {
  const passive = `passive Perception ${passivePerception(stat)}`;
  const base = stat.senses.trim();
  if (!base) return passive;
  if (base.toLowerCase().includes('passive perception')) return base;
  return `${base}, ${passive}`;
}

export function savesLine(stat: StatBlock): string {
  const prof = statProficiency(stat);
  return stat.saveProficiencies
    .map((key) => {
      const override = stat.saveOverrides[key];
      const value = override ?? abilityMod(stat.abilities[key]) + prof;
      return `${key.slice(0, 1).toUpperCase()}${key.slice(1, 3)} ${formatMod(value)}`;
    })
    .join(', ');
}

export function skillsLine(stat: StatBlock): string {
  return stat.skills
    .filter((skill) => skill.name.trim())
    .map((skill) => `${skill.name.trim()} ${formatMod(skill.modifier)}`)
    .join(', ');
}

export function creatureName(stat: StatBlock): string {
  return (stat.name.trim() || 'creature').toLowerCase();
}

export function preparedIntro(stat: StatBlock): string {
  const prepared = stat.spellcasting.prepared;
  if (prepared.introOverride.trim()) return prepared.introOverride.trim();
  const name = creatureName(stat);
  const bits: string[] = [];
  if (prepared.dc != null) bits.push(`spell save DC ${prepared.dc}`);
  if (prepared.attack != null) bits.push(`${formatMod(prepared.attack)} to hit with spell attacks`);
  const paren = bits.length ? ` (${bits.join(', ')})` : '';
  const klass = prepared.className.trim() || 'spellcaster';
  return `The ${name} is a ${ordinal(prepared.casterLevel)}-level spellcaster. Its spellcasting ability is ${ABILITY_NAME[prepared.ability]}${paren}. The ${name} has the following ${klass} spells prepared:`;
}

export function innateIntro(stat: StatBlock): string {
  const innate = stat.spellcasting.innate;
  if (innate.introOverride.trim()) return innate.introOverride.trim();
  const name = creatureName(stat);
  const bits: string[] = [];
  if (innate.dc != null) bits.push(`spell save DC ${innate.dc}`);
  if (innate.attack != null) bits.push(`${formatMod(innate.attack)} to hit with spell attacks`);
  const paren = bits.length ? ` (${bits.join(', ')})` : '';
  const notes = innate.notes.trim() || 'It can innately cast the following spells, requiring no material components:';
  return `The ${name}'s innate spellcasting ability is ${ABILITY_NAME[innate.ability]}${paren}. ${notes}`;
}

export function innateGroupLabel(group: InnateGroup): string {
  if (group.customLabel.trim()) return group.customLabel.trim();
  if (group.maxUses <= 0) return 'At will';
  const base = group.maxUses === 1 ? '1/Day' : `${group.maxUses}/Day`;
  return group.each ? `${base} each` : base;
}

export function tierLabel(tier: SpellTier): string {
  if (tier.level <= 0) return 'Cantrips (at will)';
  const slots = `${tier.slots} slot${tier.slots === 1 ? '' : 's'}`;
  return `${ordinal(tier.level)} level (${slots})`;
}

export function splitSpells(spells: string): string[] {
  return spells
    .split(',')
    .map((spell) => spell.trim())
    .filter(Boolean);
}

export function multiplierFor(monsterCount: number, partySize: number): number {
  const steps = [1, 1.5, 2, 2.5, 3, 4];
  let index = 0;
  if (monsterCount <= 1) index = 0;
  else if (monsterCount === 2) index = 1;
  else if (monsterCount <= 6) index = 2;
  else if (monsterCount <= 10) index = 3;
  else if (monsterCount <= 14) index = 4;
  else index = 5;
  if (partySize > 0 && partySize < 3) index = Math.min(steps.length - 1, index + 1);
  if (partySize >= 6) index = Math.max(0, index - 1);
  return steps[index];
}

export interface EncounterBudget {
  monsterCount: number;
  rawXp: number;
  allyXp: number;
  allyCount: number;
  multiplier: number;
  adjustedXp: number;
  partySize: number;
  partyLevel: number;
  characterLevels: { name: string; level: number }[] | null;
  difficulty: Difficulty | null;
  thresholds: { easy: number; medium: number; hard: number; deadly: number } | null;
  lines: { name: string; count: number; xp: number }[];
  missing: number;
}

export function encounterBudget(
  encounter: Encounter,
  stats: StatBlock[],
  pcs: PlayerCharacter[],
): EncounterBudget {
  const lines: EncounterBudget['lines'] = [];
  let monsterCount = 0;
  let rawXp = 0;
  let allyXp = 0;
  let allyCount = 0;
  let missing = 0;
  for (const row of encounter.creatures) {
    const count = Math.max(0, Math.trunc(row.count));
    const stat = stats.find((entry) => entry.id === row.statBlockId);
    if (!stat) {
      missing += 1;
      continue;
    }
    const xp = statXp(stat);
    if (row.ally) {
      allyCount += count;
      allyXp += xp * count;
      lines.push({ name: `${stat.name || 'Creature'} (ally)`, count, xp });
      continue;
    }
    monsterCount += count;
    rawXp += xp * count;
    lines.push({ name: stat.name || 'Creature', count, xp });
  }
  const threatXp = Math.max(0, rawXp - allyXp);
  const linkedPcs = encounter.pcIds
    .map((id) => pcs.find((pc) => pc.id === id))
    .filter((pc): pc is PlayerCharacter => Boolean(pc));
  const characterLevels = linkedPcs.length
    ? linkedPcs.map((pc) => ({ name: pc.name || 'Character', level: Math.min(20, Math.max(1, Math.trunc(pc.level || 1))) }))
    : null;
  const partySize = characterLevels ? characterLevels.length : (encounter.partySizeOverride ?? 0);
  const partyLevel = Math.min(20, Math.max(1, Math.trunc(encounter.partyLevel || 1)));
  const multiplier = multiplierFor(monsterCount, partySize);
  const adjustedXp = threatXp * multiplier;
  const thresholds = characterLevels
    ? characterLevels.reduce(
        (sum, pc) => {
          const band = THRESHOLDS[pc.level];
          return {
            easy: sum.easy + band[0],
            medium: sum.medium + band[1],
            hard: sum.hard + band[2],
            deadly: sum.deadly + band[3],
          };
        },
        { easy: 0, medium: 0, hard: 0, deadly: 0 },
      )
    : partySize > 0
      ? {
          easy: THRESHOLDS[partyLevel][0] * partySize,
          medium: THRESHOLDS[partyLevel][1] * partySize,
          hard: THRESHOLDS[partyLevel][2] * partySize,
          deadly: THRESHOLDS[partyLevel][3] * partySize,
        }
      : null;
  let difficulty: Difficulty | null = null;
  if (thresholds && monsterCount > 0) {
    if (adjustedXp < thresholds.easy) difficulty = 'Trivial';
    else if (adjustedXp < thresholds.medium) difficulty = 'Easy';
    else if (adjustedXp < thresholds.hard) difficulty = 'Medium';
    else if (adjustedXp < thresholds.deadly) difficulty = 'Hard';
    else difficulty = 'Deadly';
  }
  return {
    monsterCount,
    rawXp,
    allyXp,
    allyCount,
    multiplier,
    adjustedXp,
    partySize,
    partyLevel,
    characterLevels,
    difficulty,
    thresholds,
    lines,
    missing,
  };
}

/** 1 -> A, 26 -> Z, 27 -> AA. */
export function columnLabel(index: number): string {
  let n = Math.max(1, Math.trunc(index));
  let label = '';
  while (n > 0) {
    n -= 1;
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26);
  }
  return label;
}

export function skillAbilityKey(skill: { name: string; ability?: AbilityKey }): AbilityKey | null {
  if (skill.ability) return skill.ability;
  const known = SKILL_ABILITIES.find((entry) => entry.name.toLowerCase() === skill.name.trim().toLowerCase());
  return known?.ability ?? null;
}

export function abilityDelta(base: Record<AbilityKey, number>, current: Record<AbilityKey, number>, key: AbilityKey): number {
  return abilityMod(current[key]) - abilityMod(base[key]);
}

export interface AdjustedNumber {
  original: number;
  current: number;
}

export function adjustedSave(stat: StatBlock, key: AbilityKey, currentAbilities: Record<AbilityKey, number>): AdjustedNumber {
  const prof = statProficiency(stat);
  const original = stat.saveOverrides[key] ?? abilityMod(stat.abilities[key]) + prof;
  return { original, current: original + abilityDelta(stat.abilities, currentAbilities, key) };
}

export function adjustedSkill(stat: StatBlock, skill: SkillEntry, currentAbilities: Record<AbilityKey, number>): AdjustedNumber {
  const ability = skillAbilityKey(skill);
  const original = skill.modifier;
  return { original, current: ability ? original + abilityDelta(stat.abilities, currentAbilities, ability) : original };
}

export function adjustedPassiveScore(stat: StatBlock, currentAbilities: Record<AbilityKey, number>): AdjustedNumber {
  const original = passivePerception(stat);
  const perception = stat.skills.find((skill) => skill.name.trim().toLowerCase() === 'perception');
  if (stat.passivePerception == null && perception) {
    return { original, current: 10 + adjustedSkill(stat, perception, currentAbilities).current };
  }
  return { original, current: original + abilityDelta(stat.abilities, currentAbilities, 'wis') };
}

export function adjustedSpellNumber(stat: StatBlock, ability: AbilityKey, value: number | null, currentAbilities: Record<AbilityKey, number>): AdjustedNumber | null {
  if (value == null) return null;
  return { original: value, current: value + abilityDelta(stat.abilities, currentAbilities, ability) };
}

export function formatAdjusted(original: number, current: number): string {
  if (original === current) return formatMod(original);
  return `${formatMod(current)} (was ${formatMod(original)})`;
}

export function rollInitiative(dexScore: number, random: () => number = Math.random): number {
  return 1 + Math.floor(random() * 20) + abilityMod(dexScore);
}

export function challengePhrase(stat: StatBlock): string {
  return `Challenge ${stat.cr.trim() || '0'} (${formatXp(statXp(stat))} XP)`;
}
