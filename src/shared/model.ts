import { isOfficialId, officialMonsters, officialStat } from './official';
import { columnLabel } from './rules';
import { defaultDmScreen, defaultPanel } from './srd';
import {
  ABILITY_KEYS,
  SIZES,
  USE_KINDS,
  type AbilityKey,
  type Combat,
  type CreatureState,
  type DmPanel,
  type DmScreen,
  type EffectNote,
  type Encounter,
  type EncounterCreature,
  type Feature,
  type InnateCasting,
  type InnateGroup,
  type LibraryFile,
  type LimitedUse,
  type PlayerCharacter,
  type PcState,
  type PreparedCasting,
  type Size,
  type SkillEntry,
  type Speeds,
  type SpellTier,
  type Spellcasting,
  type StatBlock,
  type UseKind,
} from './types';

export function nowIso(): string {
  return new Date().toISOString();
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function noUse(): LimitedUse {
  return { kind: 'none', max: 0, rechargeMin: 5, rechargeMax: 6, customLabel: '' };
}

export function dayUse(max: number): LimitedUse {
  return { kind: 'day', max, rechargeMin: 5, rechargeMax: 6, customLabel: '' };
}

export function rechargeUse(min = 5, maxDie = 6): LimitedUse {
  return { kind: 'recharge', max: 1, rechargeMin: min, rechargeMax: maxDie, customLabel: '' };
}

export function makeFeature(id: string, name: string, text: string, use: LimitedUse = noUse()): Feature {
  return { id, name, text, use };
}

export function emptySpeeds(walk = 30): Speeds {
  return { walk, fly: 0, swim: 0, climb: 0, burrow: 0, hover: false };
}

export function emptyAbilities(): Record<AbilityKey, number> {
  return { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}

export function emptyInnate(): InnateCasting {
  return {
    enabled: false,
    ability: 'cha',
    dc: null,
    attack: null,
    notes: 'It can innately cast the following spells, requiring no material components:',
    introOverride: '',
    groups: [],
  };
}

export function emptyPrepared(): PreparedCasting {
  return {
    enabled: false,
    ability: 'int',
    casterLevel: 1,
    className: 'wizard',
    dc: null,
    attack: null,
    introOverride: '',
    tiers: [],
  };
}

export function emptySpellcasting(): Spellcasting {
  return { innate: emptyInnate(), prepared: emptyPrepared() };
}

const SEEDED_AT = '2026-01-01T00:00:00.000Z';

export function createStatBlock(partial: Partial<StatBlock> = {}): StatBlock {
  const base: StatBlock = {
    id: uid(),
    name: 'New Creature',
    size: 'Medium',
    type: 'humanoid',
    alignment: 'unaligned',
    ac: 10,
    acNote: '',
    hp: 10,
    hitDice: '2d8',
    speeds: emptySpeeds(),
    abilities: emptyAbilities(),
    saveProficiencies: [],
    saveOverrides: {},
    skills: [],
    damageVulnerabilities: '',
    damageResistances: '',
    damageImmunities: '',
    conditionImmunities: '',
    senses: '',
    passivePerception: null,
    languages: '',
    cr: '0',
    xpOverride: null,
    profOverride: null,
    traits: [],
    actions: [],
    bonusActions: [],
    reactions: [],
    legendaryActions: [],
    legendaryActionCount: 0,
    legendaryResistance: 0,
    lairActions: [],
    lairIntro:
      "On initiative count 20 (losing initiative ties), the creature can take one of the following lair actions. It can't use the same effect two rounds in a row.",
    spellcasting: emptySpellcasting(),
    image: null,
    imageFocus: { x: 50, y: 50 },
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  };
  return {
    ...base,
    ...partial,
    speeds: { ...base.speeds, ...partial.speeds },
    abilities: { ...base.abilities, ...partial.abilities },
    saveOverrides: { ...partial.saveOverrides },
    spellcasting: partial.spellcasting ?? base.spellcasting,
    id: partial.id ?? base.id,
    createdAt: partial.createdAt ?? nowIso(),
    updatedAt: partial.updatedAt ?? nowIso(),
  };
}

export function createPc(partial: Partial<PlayerCharacter> = {}): PlayerCharacter {
  const stamp = nowIso();
  return {
    id: partial.id ?? uid(),
    name: partial.name ?? 'New Character',
    level: partial.level ?? 1,
    maxHp: partial.maxHp ?? 10,
    currentHp: partial.currentHp ?? partial.maxHp ?? 10,
    ac: partial.ac ?? 10,
    dexScore: partial.dexScore ?? 10,
    notes: partial.notes ?? '',
    createdAt: partial.createdAt ?? stamp,
    updatedAt: partial.updatedAt ?? stamp,
  };
}

export function createEncounter(partial: Partial<Encounter> = {}): Encounter {
  const stamp = nowIso();
  return {
    id: partial.id ?? uid(),
    name: partial.name ?? 'New Encounter',
    creatures: partial.creatures ?? [],
    pcIds: partial.pcIds ?? [],
    partyLevel: partial.partyLevel ?? 1,
    partySizeOverride: partial.partySizeOverride ?? null,
    notes: partial.notes ?? '',
    createdAt: partial.createdAt ?? stamp,
    updatedAt: partial.updatedAt ?? stamp,
  };
}

export function blankCreatureState(stat: StatBlock, displayName: string, instanceId = uid()): CreatureState {
  return {
    instanceId,
    statBlockId: stat.id,
    displayName,
    initiative: null,
    currentHp: stat.hp,
    currentAc: stat.ac,
    currentSpeeds: { ...stat.speeds },
    currentAbilities: { ...stat.abilities },
    featureSpent: {},
    legendarySpent: 0,
    legendaryResistanceSpent: 0,
    innateSpent: {},
    slotsSpent: {},
    effects: [],
  };
}

export function pcStateFrom(pc: PlayerCharacter, instanceId = uid()): PcState {
  return {
    instanceId,
    pcId: pc.id,
    name: pc.name,
    maxHp: pc.maxHp,
    currentHp: pc.currentHp,
    tempHp: 0,
    ac: pc.ac,
    modifiedAc: pc.ac,
    dexScore: pc.dexScore,
    initiative: null,
    effects: [],
  };
}

export function createEmptyCombat(name = 'Untitled Combat'): Combat {
  const stamp = nowIso();
  return {
    id: uid(),
    name,
    encounterId: null,
    round: 0,
    started: false,
    order: [],
    activeId: null,
    viewId: null,
    creatures: [],
    pcs: [],
    snapshots: {},
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  const index = items.findIndex((entry) => entry.id === item.id);
  if (index === -1) return [item, ...items];
  const next = items.slice();
  next[index] = item;
  return next;
}

export function touch<T extends { updatedAt: string }>(item: T): T {
  return { ...item, updatedAt: nowIso() };
}

export function saveStat(lib: LibraryFile, stat: StatBlock): LibraryFile {
  return { ...lib, statBlocks: upsertById(lib.statBlocks, touch(stat)) };
}

export function savePc(lib: LibraryFile, pc: PlayerCharacter): LibraryFile {
  return { ...lib, pcs: upsertById(lib.pcs, touch(pc)) };
}

export function saveEncounter(lib: LibraryFile, encounter: Encounter): LibraryFile {
  return { ...lib, encounters: upsertById(lib.encounters, touch(encounter)) };
}

export function saveCombat(lib: LibraryFile, combat: Combat): LibraryFile {
  return { ...lib, combats: upsertById(lib.combats, touch(combat)) };
}

export function duplicateStatBlock(stat: StatBlock): StatBlock {
  const copy = structuredClone(stat);
  const stamp = nowIso();
  return { ...copy, id: uid(), name: `${stat.name} (copy)`, createdAt: stamp, updatedAt: stamp };
}

/** An editable custom creature made from a read-only SRD stat block. */
export function copyOfficialStat(stat: StatBlock): StatBlock {
  const copy = structuredClone(stat);
  const stamp = nowIso();
  return { ...copy, id: uid(), name: `${stat.name} (Copy)`, image: null, createdAt: stamp, updatedAt: stamp };
}

export function creatureCatalog(custom: StatBlock[]): StatBlock[] {
  const owned = new Set(custom.map((stat) => stat.id));
  return [...custom, ...officialMonsters.filter((stat) => !owned.has(stat.id))];
}

export function resolveStat(custom: StatBlock[], id: string): StatBlock | undefined {
  return custom.find((stat) => stat.id === id) ?? officialStat(id);
}

export function catalogOnly(custom: StatBlock[], id: string): boolean {
  return !custom.some((stat) => stat.id === id) && isOfficialId(id);
}

export function duplicatePc(pc: PlayerCharacter): PlayerCharacter {
  const stamp = nowIso();
  return { ...pc, id: uid(), name: `${pc.name} (copy)`, createdAt: stamp, updatedAt: stamp };
}

export function duplicateEncounter(encounter: Encounter): Encounter {
  const stamp = nowIso();
  return {
    ...structuredClone(encounter),
    id: uid(),
    name: `${encounter.name} (copy)`,
    creatures: encounter.creatures.map((row) => ({ ...row, id: uid() })),
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function duplicateCombat(combat: Combat): Combat {
  const idMap = new Map<string, string>();
  const creatures = combat.creatures.map((creature) => {
    const instanceId = uid();
    idMap.set(creature.instanceId, instanceId);
    return { ...structuredClone(creature), instanceId };
  });
  const pcs = combat.pcs.map((pc) => {
    const instanceId = uid();
    idMap.set(pc.instanceId, instanceId);
    return { ...structuredClone(pc), instanceId };
  });
  const mapId = (id: string | null) => (id ? idMap.get(id) ?? null : null);
  const stamp = nowIso();
  return {
    ...structuredClone(combat),
    id: uid(),
    name: `${combat.name} (copy)`,
    creatures,
    pcs,
    order: combat.order.map((id) => idMap.get(id) ?? id),
    activeId: mapId(combat.activeId),
    viewId: mapId(combat.viewId),
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function encounterCreatureLabels(
  encounter: Encounter,
  stats: StatBlock[],
): { rowId: string; labels: string[] }[] {
  const totals = new Map<string, number>();
  for (const row of encounter.creatures) {
    totals.set(row.statBlockId, (totals.get(row.statBlockId) ?? 0) + Math.max(0, row.count));
  }
  const seen = new Map<string, number>();
  return encounter.creatures.map((row) => {
    const stat = stats.find((entry) => entry.id === row.statBlockId);
    const name = stat?.name?.trim() || 'Missing creature';
    const total = totals.get(row.statBlockId) ?? row.count;
    const labels: string[] = [];
    const count = Math.max(0, Math.trunc(row.count));
    for (let i = 0; i < count; i += 1) {
      const n = (seen.get(row.statBlockId) ?? 0) + 1;
      seen.set(row.statBlockId, n);
      labels.push(total > 1 ? `${name} ${columnLabel(n)}` : name);
    }
    return { rowId: row.id, labels };
  });
}

export function createCombatFromEncounter(lib: LibraryFile, encounter: Encounter, name?: string): Combat {
  const stats = creatureCatalog(lib.statBlocks);
  const plans = encounterCreatureLabels(encounter, stats);
  const creatures: CreatureState[] = [];
  const snapshots: Record<string, StatBlock> = {};
  for (const row of encounter.creatures) {
    const stat = stats.find((entry) => entry.id === row.statBlockId);
    const plan = plans.find((entry) => entry.rowId === row.id);
    if (!stat || !plan) continue;
    snapshots[stat.id] = structuredClone(stat);
    for (const label of plan.labels) {
      creatures.push({ ...blankCreatureState(stat, label), ally: Boolean(row.ally) });
    }
  }
  const pcs: PcState[] = [];
  for (const pcId of encounter.pcIds) {
    const pc = lib.pcs.find((entry) => entry.id === pcId);
    if (pc) pcs.push(pcStateFrom(pc));
  }
  const stamp = nowIso();
  return {
    id: uid(),
    name: name?.trim() || encounter.name || 'Combat',
    encounterId: encounter.id,
    round: 0,
    started: false,
    order: [...creatures.map((creature) => creature.instanceId), ...pcs.map((pc) => pc.instanceId)],
    activeId: null,
    viewId: null,
    creatures,
    pcs,
    snapshots,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function addCreaturesToCombat(combat: Combat, stat: StatBlock, count: number): Combat {
  const n = Math.min(40, Math.max(1, Math.trunc(count)));
  const source = combat.snapshots[stat.id] ?? stat;
  const same = combat.creatures.filter((creature) => creature.statBlockId === source.id);
  const numberThem = same.length + n > 1;
  let creatures = combat.creatures.slice();
  if (numberThem) {
    let index = 0;
    creatures = creatures.map((creature) => {
      if (creature.statBlockId !== source.id) return creature;
      index += 1;
      return { ...creature, displayName: `${source.name} ${columnLabel(index)}` };
    });
  }
  const labels = numberThem
    ? Array.from({ length: n }, (_, index) => `${source.name} ${columnLabel(same.length + 1 + index)}`)
    : [source.name];
  const created = labels.map((label) => blankCreatureState(source, label));
  return {
    ...combat,
    snapshots: combat.snapshots[source.id] ? combat.snapshots : { ...combat.snapshots, [source.id]: structuredClone(source) },
    creatures: [...creatures, ...created],
    order: [...combat.order, ...created.map((creature) => creature.instanceId)],
  };
}

export function addPcToCombat(combat: Combat, pc: PlayerCharacter): Combat {
  if (pc.id && combat.pcs.some((entry) => entry.pcId === pc.id)) return combat;
  const state = pcStateFrom(pc);
  return {
    ...combat,
    pcs: [...combat.pcs, state],
    order: [...combat.order, state.instanceId],
  };
}

export function removeCombatant(combat: Combat, instanceId: string): Combat {
  const creatures = combat.creatures.filter((creature) => creature.instanceId !== instanceId);
  const pcs = combat.pcs.filter((pc) => pc.instanceId !== instanceId);
  const order = combat.order.filter((id) => id !== instanceId);
  let activeId = combat.activeId === instanceId ? null : combat.activeId;
  if (activeId && !order.includes(activeId)) activeId = order[0] ?? null;
  const viewId = combat.viewId === instanceId ? null : combat.viewId;
  return { ...combat, creatures, pcs, order, activeId, viewId };
}

export function sortCombatOrder(combat: Combat): Combat {
  const meta = (id: string) => {
    const creature = combat.creatures.find((entry) => entry.instanceId === id);
    if (creature) {
      return {
        id,
        initiative: creature.initiative,
        dex: creature.currentAbilities.dex,
        name: creature.displayName,
      };
    }
    const pc = combat.pcs.find((entry) => entry.instanceId === id);
    return { id, initiative: pc?.initiative ?? null, dex: pc?.dexScore ?? 10, name: pc?.name ?? '' };
  };
  const order = combat.order.slice().sort((a, b) => {
    const left = meta(a);
    const right = meta(b);
    const leftInit = left.initiative ?? Number.NEGATIVE_INFINITY;
    const rightInit = right.initiative ?? Number.NEGATIVE_INFINITY;
    if (rightInit !== leftInit) return rightInit - leftInit;
    if (right.dex !== left.dex) return right.dex - left.dex;
    return left.name.localeCompare(right.name);
  });
  return { ...combat, order };
}

export function combatInProgress(combat: Combat): boolean {
  return combat.started && combat.activeId != null && combat.order.includes(combat.activeId);
}

export function advanceTurn(combat: Combat, direction: 1 | -1): Combat {
  if (combat.order.length === 0) return combat;
  if (!combatInProgress(combat)) {
    if (direction < 0) return { ...combat, started: false, activeId: null, viewId: null, round: 0 };
    return landOn({ ...combat, started: true }, combat.order[0], 1, true);
  }
  const index = combat.order.indexOf(combat.activeId as string);
  if (direction < 0 && index <= 0 && combat.round <= 1) {
    return { ...combat, started: false, activeId: null, viewId: null, round: 0 };
  }
  let nextIndex = index + direction;
  let round = combat.round;
  if (nextIndex >= combat.order.length) {
    nextIndex = 0;
    round += 1;
  } else if (nextIndex < 0) {
    nextIndex = combat.order.length - 1;
    round = Math.max(1, round - 1);
  }
  return landOn(combat, combat.order[nextIndex], round, direction === 1);
}

function landOn(combat: Combat, id: string, round: number, refreshLegendary: boolean): Combat {
  const creatures = refreshLegendary
    ? combat.creatures.map((creature) =>
        creature.instanceId === id ? { ...creature, legendarySpent: 0 } : creature,
      )
    : combat.creatures;
  return { ...combat, creatures, activeId: id, round, viewId: null };
}

export function resetUses(creature: CreatureState): CreatureState {
  return {
    ...creature,
    featureSpent: {},
    legendarySpent: 0,
    legendaryResistanceSpent: 0,
    innateSpent: {},
    slotsSpent: {},
  };
}

export function restoreStats(creature: CreatureState, stat: StatBlock): CreatureState {
  return {
    ...creature,
    currentHp: stat.hp,
    currentAc: stat.ac,
    currentSpeeds: { ...stat.speeds },
    currentAbilities: { ...stat.abilities },
  };
}

export function uniqueName(existing: string[], base: string): string {
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function int(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
}

function intOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null;
}

function isSize(value: unknown): value is Size {
  return typeof value === 'string' && (SIZES as readonly string[]).includes(value);
}

function isAbility(value: unknown): value is AbilityKey {
  return typeof value === 'string' && (ABILITY_KEYS as readonly string[]).includes(value);
}

function isUseKind(value: unknown): value is UseKind {
  return typeof value === 'string' && (USE_KINDS as readonly string[]).includes(value);
}

function normalizeUse(raw: unknown): LimitedUse {
  const record = asRecord(raw) ?? {};
  const kind = isUseKind(record.kind) ? record.kind : 'none';
  return {
    kind,
    max: Math.max(0, int(record.max, kind === 'none' ? 0 : 1)),
    rechargeMin: int(record.rechargeMin, 5),
    rechargeMax: int(record.rechargeMax, 6),
    customLabel: str(record.customLabel),
  };
}

function normalizeFeature(raw: unknown): Feature | null {
  const record = asRecord(raw);
  if (!record) return null;
  return {
    id: str(record.id) || uid(),
    name: str(record.name) || 'Feature',
    text: str(record.text),
    use: normalizeUse(record.use),
  };
}

function normalizeFeatures(raw: unknown): Feature[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeFeature).filter((feature): feature is Feature => feature !== null);
}

function normalizeSkills(raw: unknown): SkillEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) return [];
    return [{ id: str(record.id) || uid(), name: str(record.name), modifier: int(record.modifier, 0) }];
  });
}

function normalizeGroups(raw: unknown): InnateGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) return [];
    return [
      {
        id: str(record.id) || uid(),
        maxUses: Math.max(0, int(record.maxUses, 0)),
        each: Boolean(record.each),
        spells: str(record.spells),
        customLabel: str(record.customLabel),
      },
    ];
  });
}

function normalizeTiers(raw: unknown): SpellTier[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) return [];
    return [
      {
        id: str(record.id) || uid(),
        level: Math.max(0, int(record.level, 0)),
        slots: Math.max(0, int(record.slots, 0)),
        spells: str(record.spells),
      },
    ];
  });
}

function normalizeSpellcasting(raw: unknown): Spellcasting {
  const record = asRecord(raw);
  const innateRaw = asRecord(record?.innate);
  const preparedRaw = asRecord(record?.prepared);
  const innate = emptyInnate();
  const prepared = emptyPrepared();
  if (innateRaw) {
    innate.enabled = Boolean(innateRaw.enabled);
    innate.ability = isAbility(innateRaw.ability) ? innateRaw.ability : 'cha';
    innate.dc = intOrNull(innateRaw.dc);
    innate.attack = intOrNull(innateRaw.attack);
    innate.notes = str(innateRaw.notes, innate.notes);
    innate.introOverride = str(innateRaw.introOverride);
    innate.groups = normalizeGroups(innateRaw.groups);
  }
  if (preparedRaw) {
    prepared.enabled = Boolean(preparedRaw.enabled);
    prepared.ability = isAbility(preparedRaw.ability) ? preparedRaw.ability : 'int';
    prepared.casterLevel = Math.max(1, int(preparedRaw.casterLevel, 1));
    prepared.className = str(preparedRaw.className, 'wizard');
    prepared.dc = intOrNull(preparedRaw.dc);
    prepared.attack = intOrNull(preparedRaw.attack);
    prepared.introOverride = str(preparedRaw.introOverride);
    prepared.tiers = normalizeTiers(preparedRaw.tiers);
  }
  return { innate, prepared };
}

function normalizeAbilities(raw: unknown): Record<AbilityKey, number> {
  const record = asRecord(raw) ?? {};
  return {
    str: int(record.str, 10),
    dex: int(record.dex, 10),
    con: int(record.con, 10),
    int: int(record.int, 10),
    wis: int(record.wis, 10),
    cha: int(record.cha, 10),
  };
}

function normalizeSpeeds(raw: unknown): Speeds {
  const record = asRecord(raw) ?? {};
  return {
    walk: int(record.walk, 30),
    fly: int(record.fly, 0),
    swim: int(record.swim, 0),
    climb: int(record.climb, 0),
    burrow: int(record.burrow, 0),
    hover: Boolean(record.hover),
  };
}

function creatureFocus(value: unknown): { x: number; y: number } {
  const record = asRecord(value);
  const clamp = (n: unknown) => {
    const parsed = typeof n === 'number' && Number.isFinite(n) ? n : 50;
    return Math.min(100, Math.max(0, parsed));
  };
  return { x: clamp(record?.x), y: clamp(record?.y) };
}

function creatureImage(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!/^data:image\/(?:png|jpeg|jpg|webp);base64,/i.test(value)) return null;
  if (value.length > 750_000) return null;
  return value;
}

export function normalizeStat(raw: unknown): StatBlock | null {
  const record = asRecord(raw);
  if (!record) return null;
  const saveProficiencies = Array.isArray(record.saveProficiencies)
    ? record.saveProficiencies.filter(isAbility)
    : [];
  const overrideRaw = asRecord(record.saveOverrides) ?? {};
  const saveOverrides: Partial<Record<AbilityKey, number>> = {};
  for (const key of ABILITY_KEYS) {
    const value = intOrNull(overrideRaw[key]);
    if (value != null) saveOverrides[key] = value;
  }
  return createStatBlock({
    id: str(record.id) || uid(),
    name: str(record.name) || 'Unnamed creature',
    size: isSize(record.size) ? record.size : 'Medium',
    type: str(record.type, 'humanoid'),
    alignment: str(record.alignment, 'unaligned'),
    ac: int(record.ac, 10),
    acNote: str(record.acNote),
    hp: int(record.hp, 1),
    hitDice: str(record.hitDice, '1d8'),
    speeds: normalizeSpeeds(record.speeds),
    abilities: normalizeAbilities(record.abilities),
    saveProficiencies,
    saveOverrides,
    skills: normalizeSkills(record.skills),
    damageVulnerabilities: str(record.damageVulnerabilities),
    damageResistances: str(record.damageResistances),
    damageImmunities: str(record.damageImmunities),
    conditionImmunities: str(record.conditionImmunities),
    senses: str(record.senses),
    passivePerception: intOrNull(record.passivePerception),
    languages: str(record.languages),
    cr: str(record.cr, '0'),
    xpOverride: intOrNull(record.xpOverride),
    profOverride: intOrNull(record.profOverride),
    traits: normalizeFeatures(record.traits),
    actions: normalizeFeatures(record.actions),
    bonusActions: normalizeFeatures(record.bonusActions),
    reactions: normalizeFeatures(record.reactions),
    legendaryActions: normalizeFeatures(record.legendaryActions),
    legendaryActionCount: Math.max(0, int(record.legendaryActionCount, 0)),
    legendaryResistance: Math.max(0, int(record.legendaryResistance, 0)),
    lairActions: normalizeFeatures(record.lairActions),
    lairIntro: str(record.lairIntro),
    spellcasting: normalizeSpellcasting(record.spellcasting),
    image: creatureImage(record.image),
    imageFocus: creatureFocus(record.imageFocus),
    createdAt: str(record.createdAt) || nowIso(),
    updatedAt: str(record.updatedAt) || nowIso(),
  });
}

function normalizePc(raw: unknown): PlayerCharacter | null {
  const record = asRecord(raw);
  if (!record) return null;
  return createPc({
    id: str(record.id) || uid(),
    name: str(record.name) || 'Unnamed character',
    level: Math.min(20, Math.max(1, int(record.level, 1))),
    maxHp: int(record.maxHp, 1),
    currentHp: record.currentHp == null ? int(record.maxHp, 1) : int(record.currentHp, int(record.maxHp, 1)),
    ac: int(record.ac, 10),
    dexScore: int(record.dexScore, 10),
    notes: str(record.notes),
    createdAt: str(record.createdAt) || nowIso(),
    updatedAt: str(record.updatedAt) || nowIso(),
  });
}

function normalizeEncounter(raw: unknown): Encounter | null {
  const record = asRecord(raw);
  if (!record) return null;
  const creatures: EncounterCreature[] = Array.isArray(record.creatures)
    ? record.creatures.flatMap((entry) => {
        const row = asRecord(entry);
        if (!row || !str(row.statBlockId)) return [];
        return [
          {
            id: str(row.id) || uid(),
            statBlockId: str(row.statBlockId),
            count: Math.min(40, Math.max(1, int(row.count, 1))),
            ally: Boolean(row.ally),
          },
        ];
      })
    : [];
  const pcIds = Array.isArray(record.pcIds) ? record.pcIds.filter((id): id is string => typeof id === 'string') : [];
  return createEncounter({
    id: str(record.id) || uid(),
    name: str(record.name) || 'Untitled encounter',
    creatures,
    pcIds,
    partyLevel: Math.min(20, Math.max(1, int(record.partyLevel, 1))),
    partySizeOverride: intOrNull(record.partySizeOverride),
    notes: str(record.notes),
    createdAt: str(record.createdAt) || nowIso(),
    updatedAt: str(record.updatedAt) || nowIso(),
  });
}

function normalizeCreatureState(raw: unknown): CreatureState | null {
  const record = asRecord(raw);
  if (!record) return null;
  const speeds = normalizeSpeeds(record.currentSpeeds);
  const abilities = normalizeAbilities(record.currentAbilities);
  const numberMap = (value: unknown): Record<string, number> => {
    const source = asRecord(value) ?? {};
    const result: Record<string, number> = {};
    for (const [key, entry] of Object.entries(source)) {
      if (typeof entry === 'number' && Number.isFinite(entry)) result[key] = Math.max(0, Math.trunc(entry));
    }
    return result;
  };
  const effects = Array.isArray(record.effects)
    ? record.effects.flatMap((entry) => {
        const effect = asRecord(entry);
        if (!effect) return [];
        return [{ id: str(effect.id) || uid(), text: str(effect.text) }];
      })
    : [];
  return {
    instanceId: str(record.instanceId) || uid(),
    statBlockId: str(record.statBlockId),
    displayName: str(record.displayName) || 'Creature',
    ally: Boolean(record.ally),
    initiative: intOrNull(record.initiative),
    currentHp: int(record.currentHp, 0),
    currentAc: int(record.currentAc, 10),
    currentSpeeds: speeds,
    currentAbilities: abilities,
    featureSpent: numberMap(record.featureSpent),
    legendarySpent: Math.max(0, int(record.legendarySpent, 0)),
    legendaryResistanceSpent: Math.max(0, int(record.legendaryResistanceSpent, 0)),
    innateSpent: numberMap(record.innateSpent),
    slotsSpent: numberMap(record.slotsSpent),
    effects: effects.filter((effect) => effect.text),
  };
}

function normalizeEffects(raw: unknown, legacyText: string): EffectNote[] {
  const fromList = Array.isArray(raw)
    ? raw.flatMap((entry) => {
        const effect = asRecord(entry);
        if (!effect || !str(effect.text).trim()) return [];
        return [{ id: str(effect.id) || uid(), text: str(effect.text).trim() }];
      })
    : [];
  if (fromList.length > 0) return fromList;
  return legacyText
    .split(/\n|;|•/g)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((text) => ({ id: uid(), text }));
}

function normalizePcState(raw: unknown): PcState | null {
  const record = asRecord(raw);
  if (!record) return null;
  return {
    instanceId: str(record.instanceId) || uid(),
    pcId: str(record.pcId) || null,
    name: str(record.name) || 'Character',
    maxHp: int(record.maxHp, 1),
    currentHp: int(record.currentHp, 1),
    tempHp: int(record.tempHp, 0),
    ac: int(record.ac, 10),
    modifiedAc: int(record.modifiedAc, int(record.ac, 10)),
    dexScore: int(record.dexScore, 10),
    initiative: intOrNull(record.initiative),
    effects: normalizeEffects(record.effects, str(record.conditions)),
  };
}

function normalizeCombat(raw: unknown): Combat | null {
  const record = asRecord(raw);
  if (!record) return null;
  const creatures = Array.isArray(record.creatures)
    ? record.creatures.map(normalizeCreatureState).filter((entry): entry is CreatureState => entry !== null)
    : [];
  const pcs = Array.isArray(record.pcs)
    ? record.pcs.map(normalizePcState).filter((entry): entry is PcState => entry !== null)
    : [];
  const known = new Set([...creatures.map((entry) => entry.instanceId), ...pcs.map((entry) => entry.instanceId)]);
  const order = Array.isArray(record.order)
    ? record.order.filter((id): id is string => typeof id === 'string' && known.has(id))
    : [];
  for (const id of known) {
    if (!order.includes(id)) order.push(id);
  }
  const snapshotsRaw = asRecord(record.snapshots) ?? {};
  const snapshots: Record<string, StatBlock> = {};
  for (const [key, value] of Object.entries(snapshotsRaw)) {
    const stat = normalizeStat(value);
    if (stat) snapshots[key] = stat;
  }
  const activeId = str(record.activeId);
  const viewId = str(record.viewId);
  const stamp = nowIso();
  return {
    id: str(record.id) || uid(),
    name: str(record.name) || 'Combat',
    encounterId: str(record.encounterId) || null,
    round: (typeof record.started === 'boolean' ? record.started : Boolean(activeId && known.has(activeId)))
      ? Math.max(1, int(record.round, 1))
      : 0,
    started: typeof record.started === 'boolean' ? record.started : Boolean(activeId && known.has(activeId)),
    order,
    activeId: activeId && known.has(activeId) ? activeId : null,
    viewId: viewId && known.has(viewId) ? viewId : null,
    creatures,
    pcs,
    snapshots,
    createdAt: str(record.createdAt) || stamp,
    updatedAt: str(record.updatedAt) || stamp,
  };
}

export function normalizeLibrary(raw: unknown): LibraryFile {
  const record = asRecord(raw);
  if (!record) throw new Error('That file is not a Battle Wizard DM Desk library.');
  for (const key of ['statBlocks', 'encounters', 'pcs', 'combats'] as const) {
    if (!Array.isArray(record[key])) {
      throw new Error('That file is missing the library lists. Export a backup from Battle Wizard DM Desk and try again.');
    }
  }
  return {
    version: 1,
    statBlocks: (record.statBlocks as unknown[]).map(normalizeStat).filter((entry): entry is StatBlock => entry !== null),
    encounters: (record.encounters as unknown[]).map(normalizeEncounter).filter((entry): entry is Encounter => entry !== null),
    pcs: (record.pcs as unknown[]).map(normalizePc).filter((entry): entry is PlayerCharacter => entry !== null),
    combats: (record.combats as unknown[]).map(normalizeCombat).filter((entry): entry is Combat => entry !== null),
    dmScreen: readDmScreen(record.dmScreen),
  };
}

export function numberedCopyName(existing: string[], name: string): string {
  const base = name.trim() || 'Untitled creature';
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base} (${n})`)) n += 1;
  return `${base} (${n})`;
}

export function parseCreatureFile(raw: unknown): StatBlock {
  const record = asRecord(raw);
  if (!record) throw new Error('That file is not a creature. Export one from Battle Wizard DM Desk and try again.');
  if (Array.isArray(record.statBlocks) || Array.isArray(record.encounters) || Array.isArray(record.combats)) {
    throw new Error('That file is a whole library. Use Import Library instead.');
  }
  const nested = asRecord(record.creature) ?? asRecord(record.statBlock);
  const body = nested ?? record;
  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new Error('That file is not a creature. It needs a name.');
  }
  const stat = normalizeStat(body);
  if (!stat) throw new Error('That file could not be read as a creature.');
  return stat;
}

function readDmScreen(raw: unknown): DmScreen | undefined {
  if (raw == null) return undefined;
  const record = asRecord(raw);
  if (!record || !Array.isArray(record.panels)) return defaultDmScreen();
  const defaults = defaultDmScreen().panels;
  const used = new Set<string>();
  const panels: DmPanel[] = [];
  for (const item of record.panels) {
    const panel = asRecord(item);
    if (!panel) continue;
    const id = str(panel.id) || uid();
    const builtinDefault = defaultPanel(id);
    panels.push({
      id,
      title: str(panel.title, builtinDefault?.title || 'Untitled panel'),
      body: typeof panel.body === 'string' ? panel.body : (builtinDefault?.body ?? ''),
      builtin: Boolean(panel.builtin) || Boolean(builtinDefault),
      hidden: Boolean(panel.hidden),
    });
    used.add(id);
  }
  for (const panel of defaults) {
    if (!used.has(panel.id)) panels.push({ ...panel });
  }
  return { panels };
}

export function mergeLibrary(current: LibraryFile, incoming: LibraryFile): LibraryFile {
  return {
    version: 1,
    statBlocks: mergeById(current.statBlocks, incoming.statBlocks),
    encounters: mergeById(current.encounters, incoming.encounters),
    pcs: mergeById(current.pcs, incoming.pcs),
    combats: mergeById(current.combats, incoming.combats),
    dmScreen: incoming.dmScreen ?? current.dmScreen,
  };
}

function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const map = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) map.set(item.id, item);
  return [...map.values()];
}

export function emptyLibrary(): LibraryFile {
  return { version: 1, statBlocks: [], encounters: [], pcs: [], combats: [] };
}
