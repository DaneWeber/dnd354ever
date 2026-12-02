/**
 * The package's library exports match what bnb-spellbook.d.ts declares.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import * as library from '../standalone';

describe('package library', () => {
  it('exports every value bnb-spellbook.d.ts declares, and no others', () => {
    const declarations = fs.readFileSync(path.resolve(__dirname, '../../bnb-spellbook.d.ts'), 'utf8');
    const declared = [...declarations.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
    expect(Object.keys(library).sort()).toEqual(declared.sort());
  });
});
