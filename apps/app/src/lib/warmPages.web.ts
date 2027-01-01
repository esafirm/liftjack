import { ctx } from 'expo-router/_ctx'

// Each page is its own file, and React shows nothing for 300 ms once a page had to wait for one.
// So the pages a tap away are fetched while the first one sits idle, one after the other.
const LATER = /onboarding|year-review|import|\(auth\)|not-found/

export function warmPages() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  const load = ctx as unknown as (key: string) => unknown
  const keys = ctx.keys().filter((key) => !LATER.test(key))
  const next = async () => {
    for (const key of keys) await Promise.resolve(load(key)).catch(() => {})
  }
  setTimeout(() => void next(), 300)
}
