import { app, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { compareVersions, notesSummary } from '../shared/version';

const RELEASES_URL = 'https://api.github.com/repos/deiongaton/battle-wizard-dm-desk/releases/latest';
const RELEASE_PAGE = 'https://github.com/deiongaton/battle-wizard-dm-desk/releases/latest';

export interface UpdateInfo {
  current: string;
  latest: string;
  available: boolean;
  portable: boolean;
  notes: string;
  releaseUrl: string;
  setupUrl: string | null;
  portableUrl: string | null;
}

interface GitHubRelease {
  tag_name?: string;
  html_url?: string;
  body?: string;
  assets?: { name?: string; browser_download_url?: string }[];
}

function portableBuild(): boolean {
  return Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
}

function assetUrl(release: GitHubRelease, pattern: RegExp): string | null {
  const asset = release.assets?.find((entry) => entry.name && pattern.test(entry.name) && entry.browser_download_url);
  return asset?.browser_download_url ?? null;
}

export async function checkForUpdate(): Promise<UpdateInfo> {
  const current = app.getVersion();
  const response = await fetch(RELEASES_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Battle-Wizard-DM-Desk',
    },
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  const release = (await response.json()) as GitHubRelease;
  const latest = (release.tag_name ?? current).replace(/^v/i, '');
  return {
    current,
    latest,
    available: compareVersions(latest, current) > 0,
    portable: portableBuild(),
    notes: notesSummary(release.body ?? ''),
    releaseUrl: release.html_url || RELEASE_PAGE,
    setupUrl: assetUrl(release, /Setup-.*\.exe$/i),
    portableUrl: assetUrl(release, /Portable-.*\.exe$/i),
  };
}

export async function downloadUpdate(
  url: string,
  fileName: string,
  onProgress: (received: number, total: number) => void,
): Promise<string> {
  if (!url.startsWith('https://github.com/') && !url.startsWith('https://objects.githubusercontent.com/')) {
    throw new Error('Update download must come from the GitHub release.');
  }
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Battle-Wizard-DM-Desk', Accept: 'application/octet-stream' },
    redirect: 'follow',
  });
  if (!response.ok || !response.body) throw new Error('Could not download the update.');
  const total = Number(response.headers.get('content-length') || 0);
  const dest = path.join(app.getPath('temp'), fileName);
  const file = fs.createWriteStream(dest);
  const reader = response.body.getReader();
  let received = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      received += chunk.value.byteLength;
      if (!file.write(Buffer.from(chunk.value))) {
        await new Promise<void>((resolve) => file.once('drain', () => resolve()));
      }
      onProgress(received, total);
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      file.end(() => resolve());
      file.on('error', reject);
    });
  }
  return dest;
}

export function launchInstaller(installerPath: string): void {
  spawn(installerPath, [], { detached: true, stdio: 'ignore' }).unref();
  app.quit();
}

export async function openReleasePage(url: string): Promise<void> {
  const target = url.startsWith('https://github.com/deiongaton/battle-wizard-dm-desk') ? url : RELEASE_PAGE;
  await shell.openExternal(target);
}

export function revealDownload(filePath: string): void {
  shell.showItemInFolder(filePath);
}
