/**
 * Convert the vendored 5e-bits SRD monster list into Battle Wizard stat blocks.
 * Source: data/5e-SRD-Monsters.json from https://github.com/5e-bits/5e-database
 * (MIT for the dataset; creature text is SRD 5.1, CC-BY-4.0).
 *
 * Run: node scripts/build-srd-monsters.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourcePath = new URL('../data/5e-SRD-Monsters.json', import.meta.url);
const outPath = new URL('../src/shared/srd-monsters.json', import.meta.url);
const STAMP = '2026-01-01T00:00:00.000Z';
const ABILITIES = [
  ['strength', 'str'],
  ['dexterity', 'dex'],
  ['constitution', 'con'],
  ['intelligence', 'int'],
  ['wisdom', 'wis'],
  ['charisma', 'cha'],
];

function noUse() {
  return { kind: 'none', max: 0, rechargeMin: 5, rechargeMax: 6, customLabel: '' };
}

function feet(value) {
  if (typeof value !== 'string') return 0;
  const match = value.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function formatCr(value) {
  if (value === 0.125) return '1/8';
  if (value === 0.25) return '1/4';
  if (value === 0.5) return '1/2';
  return String(value);
}

function abilityKey(word) {
  const found = ABILITIES.find(([name]) => name === String(word || '').toLowerCase());
  return found ? found[1] : 'int';
}

function listText(values) {
  if (!Array.isArray(values)) return '';
  return values
    .map((entry) => (typeof entry === 'string' ? entry : entry?.name))
    .filter(Boolean)
    .join(', ');
}

function armorNote(entry) {
  if (entry.type === 'natural') return 'natural armor';
  if (entry.type === 'spell') return entry.spell?.name || 'spell';
  if (entry.type === 'condition') return entry.condition?.name ? `while ${entry.condition.name.toLowerCase()}` : 'conditional';
  if (entry.type === 'armor') {
    const names = (entry.armor || []).map((item) => item.name).filter(Boolean);
    return names.join(', ') || 'armor';
  }
  return '';
}

function armor(entries) {
  const list = Array.isArray(entries) && entries.length ? entries : [{ value: 10 }];
  const primary = list.reduce((best, entry) => (entry.value > best.value ? entry : best), list[0]);
  const notes = list
    .map((entry) => {
      const label = armorNote(entry);
      if (list.length === 1) return label;
      return label ? `${entry.value} (${label})` : String(entry.value);
    })
    .filter(Boolean);
  return { ac: primary.value ?? 10, acNote: notes.join(', ') };
}

function speeds(speed) {
  return {
    walk: feet(speed?.walk),
    fly: feet(speed?.fly),
    swim: feet(speed?.swim),
    climb: feet(speed?.climb),
    burrow: feet(speed?.burrow),
    hover: Boolean(speed?.hover),
  };
}

function senses(value) {
  if (!value || typeof value !== 'object') return { text: '', passive: null };
  const parts = ['blindsight', 'darkvision', 'tremorsense', 'truesight']
    .filter((key) => value[key])
    .map((key) => `${key} ${value[key]}`);
  return { text: parts.join(', '), passive: Number.isFinite(value.passive_perception) ? value.passive_perception : null };
}

function usageOf(usage) {
  if (!usage || typeof usage !== 'object') return noUse();
  if (usage.type === 'per day') return { kind: 'day', max: usage.times || 1, rechargeMin: 5, rechargeMax: 6, customLabel: '' };
  if (usage.type === 'recharge on roll') {
    return { kind: 'recharge', max: 1, rechargeMin: usage.min_value || 5, rechargeMax: 6, customLabel: '' };
  }
  if (usage.type === 'recharge after rest') {
    const rests = usage.rest_types || [];
    const kind = rests.includes('short') ? 'short' : 'long';
    return { kind, max: 1, rechargeMin: 5, rechargeMax: 6, customLabel: '' };
  }
  return noUse();
}

function feature(id, entry) {
  return {
    id,
    name: entry.name || 'Feature',
    text: String(entry.desc || '').trim(),
    use: usageOf(entry.usage),
  };
}

function spellLines(desc) {
  return String(desc || '')
    .split('\n')
    .map((line) => line.replace(/^[\s*-]+/, '').trim())
    .filter(Boolean);
}

function parseSpellcasting(monster, entry) {
  const desc = String(entry.desc || '');
  const innate = /innately cast|innate spellcasting/i.test(`${entry.name}\n${desc}`);
  const ability = abilityKey(desc.match(/spellcasting ability is (\w+)/i)?.[1]);
  const dcMatch = desc.match(/spell save DC (\d+)/i);
  const attackMatch = desc.match(/([+-]\d+) to hit with spell attacks/i);
  const levelMatch = desc.match(/(\d+)(?:st|nd|rd|th)-level spellcaster/i);
  const classMatch = desc.match(/following ([\w ]+?) spells/i);
  const intro = desc.split('\n').map((line) => line.trim()).find(Boolean) || '';
  const lines = spellLines(desc).slice(1);
  if (innate) {
    const groups = [];
    for (const line of lines) {
      const atWill = line.match(/^at will:\s*(.+)$/i);
      const perDay = line.match(/^(\d+)\/day(?: each)?:\s*(.+)$/i);
      if (atWill) groups.push({ id: `${monster}-innate-${groups.length}`, maxUses: 0, each: false, spells: atWill[1], customLabel: '' });
      else if (perDay) {
        groups.push({
          id: `${monster}-innate-${groups.length}`,
          maxUses: Number(perDay[1]),
          each: /\/day each:/i.test(line),
          spells: perDay[2],
          customLabel: '',
        });
      }
    }
    if (!groups.length) return null;
    return {
      kind: 'innate',
      ability,
      dc: dcMatch ? Number(dcMatch[1]) : null,
      attack: attackMatch ? Number(attackMatch[1]) : null,
      intro,
      groups,
    };
  }
  const tiers = [];
  for (const line of lines) {
    const cantrip = line.match(/^cantrips(?: \(at will\))?:\s*(.+)$/i);
    const leveled = line.match(/^(\d+)(?:st|nd|rd|th) level \((\d+) slots?\):\s*(.+)$/i);
    if (cantrip) tiers.push({ id: `${monster}-tier-${tiers.length}`, level: 0, slots: 0, spells: cantrip[1] });
    else if (leveled) tiers.push({ id: `${monster}-tier-${tiers.length}`, level: Number(leveled[1]), slots: Number(leveled[2]), spells: leveled[3] });
  }
  if (!tiers.length) return null;
  return {
    kind: 'prepared',
    ability,
    dc: dcMatch ? Number(dcMatch[1]) : null,
    attack: attackMatch ? Number(attackMatch[1]) : null,
    level: levelMatch ? Number(levelMatch[1]) : 1,
    className: (classMatch?.[1] || 'spellcaster').trim(),
    intro,
    tiers,
  };
}

function emptySpellcasting() {
  return {
    innate: {
      enabled: false,
      ability: 'cha',
      dc: null,
      attack: null,
      notes: 'It can innately cast the following spells, requiring no material components:',
      introOverride: '',
      groups: [],
    },
    prepared: {
      enabled: false,
      ability: 'int',
      casterLevel: 1,
      className: 'wizard',
      dc: null,
      attack: null,
      introOverride: '',
      tiers: [],
    },
  };
}

function convert(monster) {
  const id = `srd:${monster.index}`;
  const ac = armor(monster.armor_class);
  const sense = senses(monster.senses);
  const saveProficiencies = [];
  const saveOverrides = {};
  const skills = [];
  for (const entry of monster.proficiencies || []) {
    const index = entry.proficiency?.index || '';
    if (index.startsWith('saving-throw-')) {
      const key = index.slice('saving-throw-'.length);
      if (ABILITIES.some(([, short]) => short === key)) {
        saveProficiencies.push(key);
        saveOverrides[key] = entry.value;
      }
    } else if (index.startsWith('skill-')) {
      const name = entry.proficiency?.name?.replace(/^Skill:\s*/i, '') || index.slice('skill-'.length);
      skills.push({ id: `${id}-skill-${skills.length}`, name, modifier: entry.value });
    }
  }
  const spellcasting = emptySpellcasting();
  const traits = [];
  let legendaryResistance = 0;
  for (const [index, entry] of (monster.special_abilities || []).entries()) {
    const legendary = String(entry.name || '').match(/legendary resistance(?: \((\d+)\/day\))?/i);
    if (legendary) {
      legendaryResistance = Number(legendary[1] || 3);
      continue;
    }
    const parsed = /spellcasting/i.test(entry.name || '') ? parseSpellcasting(id, entry) : null;
    if (parsed?.kind === 'innate') {
      spellcasting.innate = {
        ...spellcasting.innate,
        enabled: true,
        ability: parsed.ability,
        dc: parsed.dc,
        attack: parsed.attack,
        introOverride: parsed.intro,
        groups: parsed.groups,
      };
      continue;
    }
    if (parsed?.kind === 'prepared') {
      spellcasting.prepared = {
        ...spellcasting.prepared,
        enabled: true,
        ability: parsed.ability,
        casterLevel: parsed.level,
        className: parsed.className,
        dc: parsed.dc,
        attack: parsed.attack,
        introOverride: parsed.intro,
        tiers: parsed.tiers,
      };
      continue;
    }
    traits.push(feature(`${id}-trait-${index}`, entry));
  }
  const subtype = monster.subtype ? ` (${monster.subtype})` : '';
  return {
    id,
    name: monster.name,
    size: monster.size,
    type: `${monster.type || 'creature'}${subtype}`,
    alignment: monster.alignment || 'unaligned',
    ac: ac.ac,
    acNote: ac.acNote,
    hp: monster.hit_points ?? 1,
    hitDice: monster.hit_points_roll || monster.hit_dice || '',
    speeds: speeds(monster.speed),
    abilities: {
      str: monster.strength ?? 10,
      dex: monster.dexterity ?? 10,
      con: monster.constitution ?? 10,
      int: monster.intelligence ?? 10,
      wis: monster.wisdom ?? 10,
      cha: monster.charisma ?? 10,
    },
    saveProficiencies,
    saveOverrides,
    skills,
    damageVulnerabilities: listText(monster.damage_vulnerabilities),
    damageResistances: listText(monster.damage_resistances),
    damageImmunities: listText(monster.damage_immunities),
    conditionImmunities: listText(monster.condition_immunities),
    senses: sense.text,
    passivePerception: sense.passive,
    languages: monster.languages || '',
    cr: formatCr(monster.challenge_rating ?? 0),
    xpOverride: Number.isFinite(monster.xp) ? monster.xp : null,
    profOverride: Number.isFinite(monster.proficiency_bonus) ? monster.proficiency_bonus : null,
    traits,
    actions: (monster.actions || []).map((entry, index) => feature(`${id}-action-${index}`, entry)),
    bonusActions: [],
    reactions: (monster.reactions || []).map((entry, index) => feature(`${id}-reaction-${index}`, entry)),
    legendaryActions: (monster.legendary_actions || []).map((entry, index) => feature(`${id}-legendary-${index}`, entry)),
    legendaryActionCount: (monster.legendary_actions || []).length ? 3 : 0,
    legendaryResistance,
    lairActions: [],
    lairIntro: '',
    spellcasting,
    image: null,
    createdAt: STAMP,
    updatedAt: STAMP,
  };
}

const raw = JSON.parse(await readFile(sourcePath, 'utf8'));
const monsters = raw.map(convert).sort((a, b) => a.name.localeCompare(b.name));
const payload = {
  source: 'https://github.com/5e-bits/5e-database/blob/main/src/2014/en/5e-SRD-Monsters.json',
  license: 'Dataset MIT. Creature text from the System Reference Document 5.1, CC-BY-4.0.',
  monsters,
};
await writeFile(outPath, `${JSON.stringify(payload)}\n`);
console.log(`Wrote ${monsters.length} SRD monsters to ${outPath.pathname.replace(root, '')}`);
