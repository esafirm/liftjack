# Time & Calendar Days

**The rule: a row records its own day. Nothing re-derives one from whoever is reading.**

An instant does not contain a day — a day is an instant *plus a place* — so every day-scoped row stores both, and travelling does not rewrite history.

- `food_logs`, `weight_logs`: `logged_at` (UTC) + `logged_on` (`YYYY-MM-DD`). The user *picks* the day.
- `workouts`: `started_at` (UTC) + `tz_offset_minutes` (offset at start). The day *follows* from where the moment happened.

**`user_settings.timezone` is not dead and is not the source of day attribution.** It answers only questions about *now*: "what is today?" for a read with no `date` param; "30 days back from your today" (`/food/history`, `/weight/stats` send no dates); and the day/offset for a write from a client too old to send one.

## Single points of truth — do not add a fifth way to get a day

- **Server**: `apps/api/src/time.ts`. Every route goes through it; no day is worked out in a handler.
- **Client**: `packages/shared/src/utils/dateUtils.ts`, one copy, imported from `@liftjack/shared`. `entryDay(e)` for diary rows, `workoutDay(w)` for workouts — never `new Date(x).getDate()` or `.toISOString().slice(0,10)` in a page. Writes go through `withLoggedOn` / `utcOffsetMinutes` in the API layer so no screen can forget the day.

## Gotchas

- Day arithmetic counts calendar days, never 24 hours: a day with a clock change has 23 or 25.
