import fs from 'node:fs';
import path from 'node:path';

export const LEGACY_APP_DIR = 'Mythwright';
export const APP_DIR = 'Battle Wizard';

/** Copy library.json and session.json from the old Mythwright folder when the new folder has no copy yet. */
export function migrateLegacyAppData(appDataDir: string): string[] {
  const legacyDir = path.join(appDataDir, LEGACY_APP_DIR);
  const nextDir = path.join(appDataDir, APP_DIR);
  const copied: string[] = [];
  for (const file of ['library.json', 'session.json']) {
    const from = path.join(legacyDir, file);
    const to = path.join(nextDir, file);
    if (!fs.existsSync(from) || fs.existsSync(to)) continue;
    fs.mkdirSync(nextDir, { recursive: true });
    fs.copyFileSync(from, to);
    copied.push(file);
  }
  return copied;
}
