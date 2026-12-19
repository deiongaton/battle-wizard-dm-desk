export const STANDARD_DICE = [4, 6, 8, 10, 12] as const;
export const SENSE_NAMES = ['Blindsight', 'Darkvision', 'Tremorsense', 'Truesight'] as const;
export type SenseName = (typeof SENSE_NAMES)[number];

export interface SenseRow {
  name: string;
  feet: number;
}

export function parseHitDice(text: string): { count: number; die: number; extra: string; raw: string } {
  const raw = text.trim();
  const match = raw.match(/^(\d+)\s*d\s*(\d+)(.*)$/i);
  if (!match) return { count: 1, die: 8, extra: '', raw };
  return { count: Number(match[1]), die: Number(match[2]), extra: match[3].trim(), raw };
}

export function formatHitDice(count: number, die: number, extra: string): string {
  const suffix = extra.trim();
  return `${Math.max(0, Math.trunc(count))}d${Math.max(1, Math.trunc(die))}${suffix ? (suffix.startsWith('+') || suffix.startsWith('-') ? suffix : ` ${suffix}`) : ''}`;
}

export function parseSenses(text: string): { rows: SenseRow[]; leftover: string[] } {
  const rows: SenseRow[] = [];
  const leftover: string[] = [];
  for (const part of text.split(',').map((piece) => piece.trim()).filter(Boolean)) {
    if (/^passive perception\b/i.test(part)) continue;
    const match = part.match(/^(blindsight|darkvision|tremorsense|truesight)\s+(\d+)\s*ft\.?$/i);
    if (!match) {
      leftover.push(part);
      continue;
    }
    const name = SENSE_NAMES.find((sense) => sense.toLowerCase() === match[1].toLowerCase()) ?? match[1];
    rows.push({ name, feet: Number(match[2]) });
  }
  return { rows, leftover };
}

export function formatSenses(rows: SenseRow[], leftover: string[] = []): string {
  const parts = rows
    .filter((row) => row.name.trim())
    .map((row) => `${row.name.trim().toLowerCase()} ${Math.max(0, Math.trunc(row.feet))} ft.`);
  return [...parts, ...leftover.map((part) => part.trim()).filter(Boolean)].join(', ');
}
