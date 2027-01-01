# Web (react-native-web)

The web is the Expo app's `--platform web` export, not a separate app. Platform splits are `.web.tsx` / `.native.tsx` beside the shared file. The Worker in `apps/api` serves the export and the API from one address.

Single points of truth:
- `apps/app/src/theme/breakpoints.json`: read by `tailwind.config.js` and `useBreakpoint`.
- `apps/app/src/theme/motion.ts` + `useMotion`: durations, easing, reduced motion.
- `apps/app/src/lib/pageTransition.web.ts` + `src/theme/pageTransition.css`: how one page becomes the next, through the browser's view transitions. A page that opens from a row uses `ui/DetailPage`, one element for its loading and loaded states: a named element that is replaced midway drops the transition. `warmPages.web.ts` loads the other pages' code while the browser is idle, as React holds back a page that suspends for 300 ms.
- `apps/app/src/components/ui/icons.ts` + `Icon.tsx`: per-icon registry; no lucide barrel imports.
- `apps/app/src/components/ui/interaction.ts`: `WEB_BUTTON`, `interactive`, `currentStep`, `touchTarget`/`touchPad`. Every control's own box is at least 44x44 (react-native-web ignores `hitSlop`); `e2e/touch-targets.spec.ts` holds it.
- `apps/app/src/components/ui/link.ts`, `linkProps`: a real `<a>` on web.
- `apps/app/public/_headers`: CSP, the other response headers and caching, for the files of the export. The API sets its own in `apps/api/src/app.ts`. A new inline script or a new external origin needs a change here; check the browser console for CSP errors.
- Theme on web: `localStorage.setItem('theme', 'light|dark')` + `document.documentElement.classList`.

`className` on Reanimated's `Animated.View` does nothing on web: put it on a plain `View` inside.
