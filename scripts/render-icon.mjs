import { Resvg } from '@resvg/resvg-js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const svg = await readFile(new URL('../build/icon.svg', import.meta.url));
await mkdir(new URL('../build/', import.meta.url), { recursive: true });
await mkdir(new URL('../src/renderer/public/', import.meta.url), { recursive: true });

const large = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } }).render().asPng();
const small = new Resvg(svg, { fitTo: { mode: 'width', value: 256 } }).render().asPng();
const icon192 = new Resvg(svg, { fitTo: { mode: 'width', value: 192 } }).render().asPng();
const icon512 = new Resvg(svg, { fitTo: { mode: 'width', value: 512 } }).render().asPng();
await mkdir(new URL('../src/renderer/public/icons/', import.meta.url), { recursive: true });
await writeFile(new URL('../build/icon.png', import.meta.url), large);
await writeFile(new URL('../src/renderer/public/icon.png', import.meta.url), small);
await writeFile(new URL('../src/renderer/public/icons/icon-192.png', import.meta.url), icon192);
await writeFile(new URL('../src/renderer/public/icons/icon-512.png', import.meta.url), icon512);
console.log('Wrote app icons, including PWA 192 and 512.');
