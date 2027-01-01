import { useEffect, useState } from 'react'
import type { ServerInfo } from '../client'

type Probe = () => Promise<{ ok: true; info: ServerInfo } | { ok: false }>

// Module-level, so it survives remounts: the server is asked once per visit.
let cached: ServerInfo | null = null

// The server's /info. Null while loading or when it is unreachable: callers render a graceful
// fallback rather than a stuck "Loading". The probe is injected so that tests can give their own.
export function useServerInfoFrom(probe: Probe): ServerInfo | null {
  const [info, setInfo] = useState<ServerInfo | null>(cached)

  useEffect(() => {
    if (cached) {
      setInfo(cached)
      return
    }
    let active = true
    probe().then((result) => {
      if (!result.ok) return
      cached = result.info
      if (active) setInfo(result.info)
    })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return info
}

// Whether the server takes new accounts. Only an explicit false is a no: while it is unknown,
// nobody is told that they can't join.
export function registrationOpen(info: ServerInfo | null | undefined): boolean {
  return info?.registration_open !== false
}

// Whether a replayed POST /workouts with the same client_id returns the first workout instead
// of storing a second. Only an explicit true: an older server duplicates, so a queued workout
// gets one automatic send there rather than a retry loop.
export function idempotentWorkouts(info: ServerInfo | null | undefined): boolean {
  return info?.workout_client_id === true
}

// Whether a replayed POST /food with the same client_id returns the first entry instead of
// storing a second. Only an explicit true, like idempotentWorkouts(). Weight needs no flag: POST
// /weight is already one per day.
export function idempotentLogs(info: ServerInfo | null | undefined): boolean {
  return info?.log_client_id === true
}

