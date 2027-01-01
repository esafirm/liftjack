import { useCallback, useEffect, useRef, useState } from 'react'
import { type Exercise } from '@liftjack/shared'
import { client } from '../lib/liftjack'

// One user's cap on custom exercises: apps/api/src/stores/exercises.ts.
export const MAX_CUSTOM_EXERCISES = 500

export interface MyExercisesQuery {
  q?: string
  muscle_group?: string
  equipment?: string
}

export interface MyExercises {
  items: Exercise[]
  // A failed fetch leaves items empty; the catalog list beside it reports its own failure.
  failed: boolean
  reload: () => void
}

// The signed-in user's own exercises matching a query, fetched apart from the catalog.
// GET /exercises without mine is the catalog alone, and its pages are counted by length
// (useServerList), so these cannot ride on page 1; callers show them as their own group.
// Pass an already-debounced query.
export function useMyExercises(query: MyExercisesQuery, limit = 20): MyExercises {
  const [items, setItems] = useState<Exercise[]>([])
  const [failed, setFailed] = useState(false)
  const [nonce, setNonce] = useState(0)
  const latest = useRef(0)
  const { q, muscle_group, equipment } = query

  useEffect(() => {
    const id = ++latest.current
    client.exerciseAPI
      .list({ mine: true, limit, ...(q ? { q } : {}), ...(muscle_group ? { muscle_group } : {}), ...(equipment ? { equipment } : {}) })
      .then((data) => {
        if (id !== latest.current) return
        setItems(data ?? [])
        setFailed(false)
      })
      .catch(() => {
        if (id !== latest.current) return
        setItems([])
        setFailed(true)
      })
  }, [q, muscle_group, equipment, limit, nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { items, failed, reload }
}
