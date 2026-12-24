/**
 * Puts the files that read PDFs in `public/reading`, so the browser gets them from Potta and
 * not from another site. The version is in the folder name: browsers may keep them for good.
 * Runs before `npm run dev` and `npm run build`. The reading model itself is in git (`model-v6`).
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const target = join(root, 'public', 'reading');
const version = (name) => JSON.parse(readFileSync(join(modules, name, 'package.json'), 'utf8')).version;

const pdf = `pdf-${version('pdfjs-dist')}`;
const files = [
  ['pdfjs-dist/legacy/build/pdf.worker.min.mjs', `${pdf}/pdf.worker.min.mjs`],
  ['pdfjs-dist/wasm', `${pdf}/wasm`],
  ['pdfjs-dist/standard_fonts', `${pdf}/standard_fonts`],
];

mkdirSync(target, { recursive: true });
for (const name of readdirSync(target)) {
  if (/^pdf-\d/.test(name) && name !== pdf) rmSync(join(target, name), { recursive: true });
}
for (const [from, to] of files) {
  if (!existsSync(join(target, to))) cpSync(join(modules, from), join(target, to), { recursive: true });
}
