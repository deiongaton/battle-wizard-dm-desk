import { Resvg } from '@resvg/resvg-js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const svg = await readFile(new URL('../build/icon.svg', import.meta.url));
await mkdir(new URL('../build/', import.meta.url), { recursive: true });
await mkdir(new URL('../src/renderer/public/', import.meta.url), { recursive: true });

const large = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } }).render().asPng();
const small = new Resvg(svg, { fitTo: { mode: 'width', value: 256 } }).render().asPng();
await writeFile(new URL('../build/icon.png', import.meta.url), large);
await writeFile(new URL('../src/renderer/public/icon.png', import.meta.url), small);
console.log('Wrote build/icon.png and src/renderer/public/icon.png');
