import fs from 'node:fs';
import path from 'node:path';

/** Older on-disk folders, newest first. Files are copied, never deleted. */
export const LEGACY_APP_DIRS = ['Battle Wizard', 'Mythwright'] as const;
export const APP_DIR = 'Battle Wizard DM Desk';

/**
 * Copy library.json and session.json into the current app-data folder when it
 * does not already have that file. "Battle Wizard" wins over the older
 * Mythwright folder. Existing files in either old folder are left in place.
 */
export function migrateLegacyAppData(appDataDir: string): string[] {
  const nextDir = path.join(appDataDir, APP_DIR);
  const copied: string[] = [];
  for (const file of ['library.json', 'session.json']) {
    const to = path.join(nextDir, file);
    if (fs.existsSync(to)) continue;
    for (const legacyName of LEGACY_APP_DIRS) {
      const from = path.join(appDataDir, legacyName, file);
      if (!fs.existsSync(from)) continue;
      fs.mkdirSync(nextDir, { recursive: true });
      fs.copyFileSync(from, to);
      copied.push(file);
      break;
    }
  }
  return copied;
}
