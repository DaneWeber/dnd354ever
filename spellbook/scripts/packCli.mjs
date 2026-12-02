#!/usr/bin/env node
/**
 * Lay out the installable bnb-spellbook package in a directory:
 *
 *   npm run build:cli && node scripts/packCli.mjs <dir>
 *
 * The package holds the bundles from dist-cli/, their types, a README, and a
 * package.json with no dependencies and no scripts, so a project can install
 * it straight from git without building anything:
 *
 *   pnpm add -D github:DaneWeber/dnd354ever#spellbook-cli
 *
 * The deploy workflow commits this directory to the spellbook-cli branch.
 * Existing files in <dir> other than .git are replaced.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2];
if (!target) {
  console.error('Usage: node scripts/packCli.mjs <dir>');
  process.exit(2);
}
const outDir = path.resolve(target);
const bundleDir = path.join(PACKAGE_DIR, 'dist-cli');
if (!fs.existsSync(path.join(bundleDir, 'index.mjs'))) {
  console.error('dist-cli/ is missing: run `npm run build:cli` first.');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
for (const entry of fs.readdirSync(outDir)) {
  if (entry !== '.git') fs.rmSync(path.join(outDir, entry), { recursive: true, force: true });
}

const source = JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8'));
const manifest = {
  name: 'bnb-spellbook',
  version: source.version,
  description: source.description,
  type: 'module',
  bin: source.bin,
  exports: source.exports,
  files: source.files,
  engines: source.engines,
  repository: { type: 'git', url: 'https://github.com/DaneWeber/dnd354ever.git', directory: 'spellbook' },
};
fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
fs.cpSync(bundleDir, path.join(outDir, 'dist-cli'), { recursive: true });
fs.copyFileSync(path.join(PACKAGE_DIR, 'bnb-spellbook.d.ts'), path.join(outDir, 'bnb-spellbook.d.ts'));
fs.writeFileSync(
  path.join(outDir, 'README.md'),
  `# bnb-spellbook

Printable D&D 3.5 spellbooks from BeefBrain character sheets (\`.bnb.yaml\`).
Built from [spellbook/](https://github.com/DaneWeber/dnd354ever/tree/main/spellbook)
on the main branch; do not edit this branch by hand.

\`\`\`bash
pnpm add -D github:DaneWeber/dnd354ever#spellbook-cli
pnpm exec bnb-spellbook characters/*.bnb.yaml --out build/spellbooks
\`\`\`

\`\`\`js
import { renderBeefBrainSheet } from 'bnb-spellbook';
const { spellbooks, report } = renderBeefBrainSheet(yamlText);
\`\`\`

See the spellbook README for every option.
`
);
console.log(`Wrote the bnb-spellbook package to ${outDir}`);
