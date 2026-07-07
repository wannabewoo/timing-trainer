# Week 2 Notes

## Bugs found and fixed

- `create-vite` scaffolded with `oxlint` instead of ESLint — removed oxlint, added ESLint flat config (`eslint.config.js`) + `eslint-config-prettier` + Prettier per spec.
- `tsconfig.app.json` / `tsconfig.node.json` didn't set `"strict": true` explicitly — added to both.
- TS `erasableSyntaxOnly` rejected constructor parameter-property shorthand in `PlaybackClock`/`NoteCueScheduler` — rewrote as explicit field assignment in the constructor body.
- `resolveJsonModule` was missing, so the schema test's `import sampleCombo from '.../sample-combo.json'` failed to typecheck — added to `tsconfig.app.json`.
- ESLint flagged an unused destructured `_loop` var in `combo.schema.test.ts` — rewrote the "missing loop field" test to delete the key from a copied object instead of destructuring.
- Applying the 70/30 flex split classes directly to the `<canvas>` elements broke sizing (a replaced element's own `height: 100%` doesn't resolve against its own flex-grow size) — wrapped each canvas in a sized `div` and let the canvas fill it with `width/height: 100%`.

## Deviations from spec

- **Input offset value**: Week 1 produced two datasets (166ms interval: 130 samples, mean +8.1ms, std 42.2ms; 250ms interval: 201 samples, mean -5.6ms, std 20.8ms). Used **-5.6ms** as the default since it's the larger, much more stable sample (66% vs 25% within ±20ms). Adjustable later via `src/audio/inputOffset.ts`.
- **Input offset is wired but unconsumed**: it's persisted to localStorage and readable via `getInputOffsetMs()`, but nothing applies it yet — the only consumer (input-judgment deviation calc) is Week 4 scope.
- **Added combo import/export buttons** ("콤보 불러오기" / "콤보 내보내기") to the control bar, beyond the Week 2 control list, so `src/data`'s JSON import/export is exercised end-to-end without building the full combo editor (still out of scope).
- **Default keymap is hardcoded**: `src/data/keymapStore.ts` binds the sample combo's three skills to fixed keys (magnum_punch→KeyA, double_blast→KeyS, jump→Space) since the key-binding settings screen is Week 4+ scope.
