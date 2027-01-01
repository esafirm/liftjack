# Testing and CI

Push each test to the lowest layer that can cover it.

| Layer | Where | Run it, from the repo root |
|---|---|---|
| Plain functions, stores, components | `packages/shared/src/**/*.test.ts`, `apps/app/src/**/*.test.ts(x)` | `npm run shared:test` and `npm test -w @liftjack/app` |
| The API: status codes, validation, whose row it is, what is stored | `apps/api/tests`, in Node over `node:sqlite` | `npm test -w @liftjack/api` |
| What a person does in the browser | `apps/app/e2e`, Playwright against `wrangler dev` | below |

Before a push, also `npm run lint -w @liftjack/app` and `type-check` in all three workspaces. `.github/workflows/ci.yml` runs all of this, and the bundle budget (`apps/app/perf-budget.json`). Never push a change you have seen fail, and never skip or weaken a failing test.

## End to end

```bash
npm run web -w @liftjack/api                     # build the web app
npm run dev -w @liftjack/api                     # needs DEV_SIGN_IN=true in apps/api/.dev.vars
cd apps/app && npx playwright test --project=chromium --workers=6
npx playwright test --project=mobile --workers=4
```

`BASE_URL` points it at another port. Run one project at a time: two browser fleets on one machine time out and read like broken tests.

- **chromium** runs everything. **mobile** (WebKit as an iPhone 14) runs only what is tagged `@mobile`: flows where the phone viewport is under test, and a short smoke.
- **One fresh account per worker** (`e2e/fixtures.ts`), shared by the files that worker runs. Seed with `cleanupSeed`, and never assert that your seed is the first or only data.
- **Never `waitForTimeout`.** Wait for an assertion, a navigation or the response itself.
- "This row is gone" is `toHaveCount(0)`, not `.not.toBeVisible()`, which fails at once when two rows match for a moment.
- Pin `TZ` for local day logic (`packages/shared/jest.config.js`).
- A sideways-scroll check loads once and resizes through `sweepWidths` and `WIDTH_GROUPS` (`e2e/widths.ts`).
- **A failing network** is a black hole (accepts, never answers) or a lost response (the server stores it, the answer is swallowed), never a stopped server, which refuses at once and hides the bug. `e2e/faults.ts` has both.

## What a web screen is held to

At 390, 768, 1280 and 1920, light and dark. `e2e/polish.spec.ts` walks the first three on every route; the rest is partly held by the specs named.

| Check | Passes when | Spec |
|---|---|---|
| Layout | No sideways scroll, no text cut off at the edge | polish |
| Console | No `console.error`, no uncaught error | polish |
| Headings | One visible `h1`, sections are `h2` | polish |
| Contrast | Text 4.5:1, parts and focus ring 3:1 | a11y, interaction.test |
| Focus and keyboard | A ring on every control, never on click; Escape closes and gives focus back | shell, overlays, sheet, primitives |
| Hover, active, disabled | Each has a state, and disabled does nothing | primitives, lists |
| Links | Navigation is a real `<a href>`; Back and Forward walk the history | shell, lists |
| Inputs | The right `inputmode`, `autocomplete` and label | forms, nutrition, weight |
| Motion | Short, and none under reduced motion | motion, transitions |
