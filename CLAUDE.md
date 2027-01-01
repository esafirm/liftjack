# Liftjack

A workout, food and body weight tracker: an Expo/React Native app whose web export is the product (`apps/app`), and a TypeScript server on Cloudflare Workers with SQLite (`apps/api`). `packages/shared` holds what has no screen: types, the API client, stores and plain functions. A fork of Lyftr from commit `5a4a0059`, its last one under the MIT license.

**Never merge, cherry-pick or copy from Lyftr after `5a4a0059`**: that code is under the AGPL. `main` is GitHub's copy of Lyftr. Liftjack's branch is `cloudflare`.

This file holds what applies everywhere. Each guide in `docs/guides/` holds the rules for one area: read the matching one before changing that area. Most rules here were paid for by a bug. Where one names a file, that file is the only place the rule is enforced; a second copy is how it stops holding.

## Guides

| Before you touch | Read | The core rule |
|---|---|---|
| how anything looks | [Design](docs/guides/design.md) | One thing per screen, black and white, and type does the work. |
| a date, day or time zone | [Time & Calendar Days](docs/guides/time.md) | A row records its own day; nothing re-derives it from whoever is reading. |
| a number or weight someone types or reads | [Numbers & Locale](docs/guides/numbers.md) | Store canonical, show the user's notation; `number.ts` converts both ways. |
| screen copy | [UI Strings](docs/guides/ui-strings.md) | Copy goes through `t()`, with matching keys in every locale. |
| the API client, saving or sign-out | [Failing Requests](docs/guides/failing-requests.md) | Every request settles, and only the server may end a session. |
| how a set is entered, shown or counted | [Tracking types](docs/guides/tracking-types.md) | The exercise says what to ask for; the set says what it is. |
| a form page | [Form pages](docs/guides/form-pages.md) | Build it from `FormPage` and the shared field pieces. |
| a screen with an input near the bottom | [Keyboard](docs/guides/keyboard.md) | Give way through `KeyboardAvoid`; nothing else measures the keyboard. |
| a link into another tab | [Tabs and cross-tab links](docs/guides/tabs.md) | `router.navigate(href)`; `tabStacks.ts` decides the stack. |
| sign-in or the demo account | [Sign-in](docs/guides/sign-in.md) | Google is the only way in, and an account is its Google id. |
| web layout, transitions, motion, icons, links, headers | [Web](docs/guides/web.md) | One web export; breakpoints, motion, icons and CSP each have one home. |
| a test or CI | [Testing and CI](docs/guides/testing-and-ci.md) | The lowest layer that can cover it. |

## Data that must not be broken

- Weight is stored in **lbs**, distance in **meters**, duration in **seconds**. Units are a display convention: convert with `lbsToDisplay` / `displayToLbs` (`packages/shared/src/utils/weight.ts`) and never store a display value.
- Never delete from `exercises` while workouts or programs use them: the foreign keys don't cascade. A custom exercise is archived.
- The exercise catalog is part of the server's code (`apps/api/src/catalog`) and written by us. Never add a live call to an exercise API.
- Migrations in `apps/api/src/schema.ts` are append only; never change one that was deployed.
- The `lyftr_…` keys in the browser's storage keep their names: they hold workouts in progress.

## Code

- App API calls go through the shared client (`packages/shared/src/client.ts`, bound in `apps/app/src/lib/liftjack.ts`), never inline `axios` or `fetch`.
- Null-guard arrays from the API: `(w.exercises ?? []).forEach(...)`.
- A new page is a route file in `apps/app/app/`. Phone first (about 90% of use), desktop second: check 390px width, both themes and the empty state.
- Every control's own box is at least 44x44.
- Reuse the shared piece before writing another. No new dependency without discussion. Comment only when the reason is not obvious.

## Run and check

```bash
npm ci
npm run web -w @liftjack/api     # builds the web app into apps/app/dist
npm run dev -w @liftjack/api     # http://localhost:8787, with the settings of apps/api/.dev.vars
```

Before a push:

```bash
npm run lint -w @liftjack/app && npm run type-check --workspaces
npm run shared:test && npm test -w @liftjack/app && npm test -w @liftjack/api
```

Never build the native app locally (`expo run:*`, `expo prebuild`).

## Git

- **Never force-push or rewrite published history.** Fix forward with a new commit.
- One feature or fix per commit, nothing half-finished on `cloudflare`.
