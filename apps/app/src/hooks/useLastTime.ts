import { useEffect, useRef, useState } from 'react'
import { exerciseHistory, type HistorySet } from '@lyftr/shared'
import { client, useServerInfo, useWorkoutSession } from '../lib/lyftr'

// Last session's working sets of every exercise in the running workout, by exercise id. Asked once
// per exercise and workout. A read that fails says nothing (the workout goes on without it) and is
// asked again when the exercises change.
export function useLastTime(): Record<number, HistorySet[]> {
  const offered = exerciseHistory(useServerInfo())
  const workout = useWorkoutSession((s) => s.session?.client_id ?? s.session?.started_at)
  const ids = useWorkoutSession((s) => [...new Set(s.session?.exercises.map((e) => e.exercise_id) ?? [])].join(','))
  const [held, setHeld] = useState<{ workout?: string; sets: Record<number, HistorySet[]> }>({ sets: {} })
  const asked = useRef<{ workout?: string; ids: Set<number> }>({ ids: new Set() })

  useEffect(() => {
    if (!offered || !workout || !ids) return
    if (asked.current.workout !== workout) asked.current = { workout, ids: new Set() }
    const mine = asked.current
    for (const id of ids.split(',').map(Number)) {
      if (mine.ids.has(id)) continue
      mine.ids.add(id)
      client.exerciseAPI.getSummary(id).then(
        (summary) => {
          const sets = summary.last?.sets
          if (asked.current !== mine || !sets?.length) return
          setHeld((h) => ({ workout, sets: { ...(h.workout === workout ? h.sets : {}), [id]: sets } }))
        },
        () => { mine.ids.delete(id) },
      )
    }
  }, [offered, workout, ids])

  return held.workout === workout ? held.sets : NONE
}

const NONE: Record<number, HistorySet[]> = {}
