import type { ProgramDay } from '../types'

// A working set, and changing to the next exercise, in seconds. Rough on purpose: the answer is
// shown as "about 55 minutes" and rounded to 5.
const SET = 40
const CHANGE = 90

export function planMinutes(day: Pick<ProgramDay, 'exercises'>, restDefault = 90): number {
  const seconds = (day.exercises ?? []).reduce(
    (n, e) => n + CHANGE + (e.sets?.length ?? 0) * (SET + (e.rest_seconds ?? restDefault)), 0)
  return seconds > 0 ? Math.max(5, Math.round(seconds / 300) * 5) : 0
}
