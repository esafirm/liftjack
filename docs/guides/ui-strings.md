# UI Strings

**The rule: screen copy goes through `t()`, with keys in `packages/shared/src/i18n/locales/en.json`.**

- Single points of truth: `i18n/index.ts` (init, language registry, `resolveLanguage`, and the picker's entries/order/label: `LANGUAGE_ORDER`, `languageChoiceLabel`), `stores/language.ts` (device-level preference), `i18n/catalog.test.ts` (key, placeholder and plural parity across locales).
- The OS per-app language list is `supportedLocales` in `apps/app/app.json`, held to the registry by a test.
- Hermes has no `Intl.PluralRules`; `apps/app/src/lib/polyfills.ts` imports the polyfill.
- **The guard is lint.** `eslint-plugin-i18next` (`no-literal-string`) plus three `no-restricted-syntax` selectors fail the lint on a hard-coded string in JSX text or a string prop, and on copy passed to `apiErrorMessage`, `useAsyncAction`, `useServerList`, a `set…Error` setter or a `label`/`placeholder`/`title` default. Rule data is `packages/shared/i18n-lint.cjs`: a prop or word that is not copy is allowlisted there, once. A hit is copy to migrate, not something to silence.
- Numbers and dates are never formatted through i18next (see Numbers & Locale).

## Keys

- Dotted by screen, section, item and role (`settings.account.name.label`), never the English sentence.
- One key per context. Two screens share a key only when the role and the English are both the same.
- Never build a sentence from pieces: use `{{placeholders}}`, and `<Trans>` for copy with a link in it.
- Counts use plural keys (`_one`, `_other`), each language with the forms `Intl.PluralRules` gives it: Spanish needs `_one`, `_many` and `_other`.
- Never translate at module load: a constant that calls `t()` stays English. Store the key and call `t()` where it renders.

## Adding a language

1. Copy `en.json` to `<code>.json` and translate the values.
2. Add it to `resources` and `LANGUAGE_NAMES` in `i18n/index.ts`, and to the table in `locales/README.md`.
3. Add the code to both `supportedLocales` lists in `apps/app/app.json`.
4. Run `npm run shared:test`, which names a missing key, a changed placeholder or a missing plural form.
