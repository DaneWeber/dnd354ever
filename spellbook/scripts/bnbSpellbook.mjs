#!/usr/bin/env node
/**
 * Make a printable spellbook PDF from a BeefBrain character sheet.
 *
 *   npm run bnb -- ../don-cade.bnb.yaml
 *   npm run bnb -- ../*.bnb.yaml --out ~/spellbooks
 *   node scripts/bnbSpellbook.mjs sheet.bnb.yaml --html
 *
 * Writes <sheet>-spellbook.pdf next to each sheet (or in --out), with the same
 * spell cards and tracker the app prints. A character with more than one
 * casting class gets one file per class. The PDF is printed by a Chrome,
 * Chromium, or Edge already on the machine; set CHROME_PATH to choose one.
 * Without one, or with --html, it writes the HTML page instead, to print from
 * any browser.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// `npm run` starts in the package directory; paths given to it are relative to where it was run.
const CALLER_DIR = process.env.INIT_CWD || process.cwd();

const USAGE = `Usage: npm run bnb -- <sheet.bnb.yaml>... [options]

Options:
  --out <dir>        Write files to this directory (default: next to each sheet)
  --html             Write the HTML page only, not a PDF
  --glossary <mode>  Rules glossary: inline, appendix, or off (default: inline)
  --no-tracker       Leave out the preparation and casting tracker page
  -h, --help         Show this help

Environment:
  CHROME_PATH        Chrome, Chromium, or Edge to print the PDF with`;

function parseArgs(argv) {
  const options = { sheets: [], out: undefined, html: false, glossary: undefined, tracker: true };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg === '--html') options.html = true;
    else if (arg === '--no-tracker') options.tracker = false;
    else if (arg === '--out') options.out = argv[++i];
    else if (arg === '--glossary') options.glossary = argv[++i];
    else if (arg.startsWith('-')) throw new Error(`Unknown option ${arg}`);
    else options.sheets.push(arg);
  }
  if (options.glossary && !['inline', 'appendix', 'off'].includes(options.glossary)) {
    throw new Error(`--glossary must be inline, appendix, or off, not "${options.glossary}"`);
  }
  if (!options.help && options.sheets.length === 0) throw new Error('Name at least one .bnb.yaml file.');
  return options;
}

const isFile = file => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

const onPath = command => {
  const finder = process.platform === 'win32' ? 'where' : 'which';
  const found = spawnSync(finder, [command], { encoding: 'utf8' });
  return found.status === 0 ? found.stdout.split(/\r?\n/)[0].trim() : undefined;
};

/** A Chrome-family browser that can print a page to PDF without a window. */
function findChrome() {
  for (const variable of ['CHROME_PATH', 'PUPPETEER_EXECUTABLE_PATH']) {
    const chosen = process.env[variable];
    if (chosen) {
      if (isFile(chosen)) return chosen;
      throw new Error(`${variable} is set to ${chosen}, which is not a file.`);
    }
  }

  const commands = [
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
    'chrome', 'microsoft-edge', 'microsoft-edge-stable', 'msedge',
  ];
  for (const command of commands) {
    const found = onPath(command);
    if (found) return found;
  }

  const programFiles = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA];
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ...programFiles.filter(Boolean).flatMap(dir => [
      path.join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(dir, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ]),
  ];
  // Browsers that Playwright or Puppeteer downloaded.
  for (const cache of [path.join(os.homedir(), '.cache', 'ms-playwright'), path.join(os.homedir(), '.cache', 'puppeteer')]) {
    if (!fs.existsSync(cache)) continue;
    for (const entry of fs.readdirSync(cache, { recursive: true })) {
      if (/(^|[\\/])(chrome|headless_shell)(\.exe)?$/.test(entry)) candidates.push(path.join(cache, entry));
    }
  }
  return candidates.find(isFile);
}

function printToPdf(chrome, htmlFile, pdfFile) {
  const args = [
    '--headless',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfFile}`,
    pathToFileURL(htmlFile).href,
  ];
  // Chrome's sandbox often cannot start inside containers; the page is our own local file.
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  const run = spawnSync(chrome, args, { encoding: 'utf8', timeout: 120_000 });
  if (run.status !== 0 || !isFile(pdfFile)) {
    throw new Error(`${chrome} could not print ${htmlFile}:\n${run.stderr || run.error?.message || ''}`);
  }
}

const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exit(2);
  }
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const chrome = options.html ? undefined : findChrome();
  if (!options.html && !chrome) {
    console.warn(
      'No Chrome, Chromium, or Edge found to print a PDF, so writing HTML instead.\n' +
      'Open it in a browser and print to PDF, or set CHROME_PATH and run again.\n'
    );
  }

  const vite = await createServer({
    root: PACKAGE_DIR,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  let failed = false;
  try {
    const { importBeefBrain, describeImport, renderSpellbookHtml, SPELLS } =
      await vite.ssrLoadModule('/src/standalone.tsx');

    for (const sheet of options.sheets) {
      const sheetPath = path.resolve(CALLER_DIR, sheet);
      try {
        const result = importBeefBrain(fs.readFileSync(sheetPath, 'utf8'), SPELLS);
        const outDir = options.out ? path.resolve(CALLER_DIR, options.out) : path.dirname(sheetPath);
        fs.mkdirSync(outDir, { recursive: true });
        const base = path.basename(sheetPath).replace(/(\.bnb)?\.ya?ml$/i, '');

        console.log(`${path.relative(CALLER_DIR, sheetPath) || sheetPath}:`);
        const report = describeImport(result).split('\n');
        console.log(report.map(line => (line ? `  ${line}` : '')).join('\n'));

        for (const spellbook of result.spellbooks) {
          if (options.glossary) spellbook.printOptions = { glossary: options.glossary };
          const name = result.spellbooks.length > 1
            ? `${base}-${slug(spellbook.characterClass)}-spellbook`
            : `${base}-spellbook`;
          const htmlFile = path.join(outDir, `${name}.html`);
          fs.writeFileSync(htmlFile, renderSpellbookHtml(spellbook, { tracker: options.tracker }));

          if (chrome) {
            const pdfFile = path.join(outDir, `${name}.pdf`);
            printToPdf(chrome, htmlFile, pdfFile);
            fs.rmSync(htmlFile);
            console.log(`  → ${pdfFile}`);
          } else {
            console.log(`  → ${htmlFile}`);
          }
        }
      } catch (error) {
        failed = true;
        console.error(`${sheet}: ${error.message}`);
      }
    }
  } finally {
    await vite.close();
  }
  if (failed) process.exit(1);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
