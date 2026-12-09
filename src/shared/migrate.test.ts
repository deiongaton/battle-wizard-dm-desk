import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_DIR, migrateLegacyAppData } from './migrate';

const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('migrateLegacyAppData', () => {
  it('copies Mythwright data into Battle Wizard DM Desk and leaves the old folder alone', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-migrate-'));
    dirs.push(root);
    const legacy = path.join(root, 'Mythwright');
    fs.mkdirSync(legacy);
    fs.writeFileSync(path.join(legacy, 'library.json'), '{"version":1}');
    fs.writeFileSync(path.join(legacy, 'session.json'), '{"view":"library"}');

    expect(migrateLegacyAppData(root)).toEqual(['library.json', 'session.json']);
    expect(fs.readFileSync(path.join(root, APP_DIR, 'library.json'), 'utf8')).toBe('{"version":1}');
    expect(fs.readFileSync(path.join(legacy, 'library.json'), 'utf8')).toBe('{"version":1}');
  });

  it('prefers the Battle Wizard folder and does not replace a library already in the new folder', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-migrate-'));
    dirs.push(root);
    fs.mkdirSync(path.join(root, 'Mythwright'));
    fs.mkdirSync(path.join(root, 'Battle Wizard'));
    fs.writeFileSync(path.join(root, 'Mythwright', 'library.json'), '{"from":"mythwright"}');
    fs.writeFileSync(path.join(root, 'Battle Wizard', 'library.json'), '{"from":"battle-wizard"}');
    fs.writeFileSync(path.join(root, 'Battle Wizard', 'session.json'), '{"view":"combat"}');

    expect(migrateLegacyAppData(root)).toEqual(['library.json', 'session.json']);
    expect(fs.readFileSync(path.join(root, APP_DIR, 'library.json'), 'utf8')).toContain('battle-wizard');
    expect(fs.readFileSync(path.join(root, 'Battle Wizard', 'library.json'), 'utf8')).toContain('battle-wizard');

    fs.writeFileSync(path.join(root, APP_DIR, 'library.json'), '{"version":1,"kept":true}');
    fs.writeFileSync(path.join(root, 'Battle Wizard', 'library.json'), '{"version":1,"old":true}');
    expect(migrateLegacyAppData(root)).toEqual([]);
    expect(fs.readFileSync(path.join(root, APP_DIR, 'library.json'), 'utf8')).toContain('kept');
  });
});
