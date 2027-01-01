# Design

**The rule: one thing per screen, black and white, and type does the work.**

- Pure black with white type, or the inverse in the light theme. No accent colour: only errors and the word of a destructive action are red, and Google's G keeps its own. Muscles and charts are drawn in white and greys.
- One white (filled) button per screen. Everything else is grey or plain text.
- No boxes around things. Hairlines separate, space groups. No cards in cards, no icon tiles, no chips for facts. A filled shape has no outline.
- Corners: `rounded-xl` for controls, `rounded-2xl` for sheets and dialogs only.
- Sentence case, no spaced capitals. Facts are joined with commas ("3 sets, 90s rest"). A set reads weight first: "295 lb × 4".
- Copy says what happened or what to do, in plain words. Errors don't apologise.

## How it is built

- Colours are tokens: `packages/shared/src/theme/tokens.ts`, as Tailwind classes (`bg-surface-raised`, `text-tx-secondary`) or `useTheme()` where a class can't reach (animated values, SVG props). Never a hex in a screen.
- All text goes through `ui/Typography.tsx` (`AppText` and its wrappers). The font is Archivo, one family name per weight, so a bare `font-bold` shows the system font.
- Look in `apps/app/src/components/ui/` before drawing something. A pattern used twice moves there: one component per file, a named export, listed in `index.ts`.
- Empty lists show `EmptyState`, a failed load `ErrorState` with a retry, a first load a skeleton or `Loading`. A confirmation is a `ConfirmSheet`, never `Alert.alert`.

## On a phone

- Never re-render from a `TextInput`'s own `onFocus`: on React Native's new architecture that takes the focus away again. Drive the focus look with a Reanimated shared value, as `ui/Field.tsx` does.
- Every press shows (`active:` styles). A choice or a step also gets a haptic, with `.catch(() => {})`.
- Safe areas come from `react-native-safe-area-context`. The keyboard: [Keyboard](keyboard.md).
