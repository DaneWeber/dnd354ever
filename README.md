# bnb-spellbook

Printable D&D 3.5 spellbooks from BeefBrain character sheets (`.bnb.yaml`).
Built from [spellbook/](https://github.com/DaneWeber/dnd354ever/tree/main/spellbook)
on the main branch; do not edit this branch by hand.

```bash
pnpm add -D github:DaneWeber/dnd354ever#spellbook-cli
pnpm exec bnb-spellbook characters/*.bnb.yaml --out build/spellbooks
```

```js
import { renderBeefBrainSheet } from 'bnb-spellbook';
const { spellbooks, report } = renderBeefBrainSheet(yamlText);
```

See the spellbook README for every option.
