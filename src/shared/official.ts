import catalog from './srd-monsters.json';
import type { StatBlock } from './types';

interface SrdCatalog {
  source: string;
  license: string;
  monsters: StatBlock[];
}

const file = catalog as SrdCatalog;

/** Read-only SRD 5.1 creatures. These are not stored in the user's library. */
export const officialMonsters: StatBlock[] = file.monsters;

const byId = new Map(officialMonsters.map((stat) => [stat.id, stat]));

export function officialStat(id: string): StatBlock | undefined {
  return byId.get(id);
}

export function isOfficialId(id: string): boolean {
  return byId.has(id);
}
