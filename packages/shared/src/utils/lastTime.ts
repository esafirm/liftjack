import type { ActiveSessionSet, HistorySet } from '../types'
import { setInputs, type TrackingType } from './trackingType'
import { setOrdinals } from './workoutSets'

// What was done on each row's set the last time. The server's history holds working sets only, so
// a warm-up has none and the first working set of today meets the first of last time. It knows
// weight and reps only: an exercise that asks for a time or a distance has nothing, and one that
// asks for no weight leaves the weight out.
export function lastTimeBySet(sets: { is_warmup?: boolean }[], last: HistorySet[] | undefined, type: TrackingType): (HistorySet | undefined)[] {
  const inputs = setInputs(type)
  return setOrdinals(sets).map((o) => {
    const was = o.warmup || !inputs.reps ? undefined : last?.[o.ordinal - 1]
    return was && !inputs.weight ? { ...was, weight: 0 } : was
  })
}

// Nothing of the person's own is on the set yet. Starting a program day fills the reps with the
// plan's, so the plan's reps count as empty, and a weight, planned or typed, does not.
export const isSetEmpty = (set: ActiveSessionSet): boolean =>
  !set.completed && !(set.actual_weight > 0) &&
  (!(set.actual_reps > 0) || set.actual_reps === set.target_reps)
