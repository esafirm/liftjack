import { create } from 'zustand'
import { client, useAuthStore, useServerStore, useWorkoutOutbox } from './lyftr'
import { storage } from './storage'

// The hints of a person's first workout: log a set, the rest timer, finish. What is left to show
// is kept on the phone per account, or 'done' once a workout was finished, which ends them for good.
export const GUIDE_STEPS = ['set', 'rest', 'finish'] as const
export type GuideStep = (typeof GUIDE_STEPS)[number]

const owner = () => {
  const user = useAuthStore.getState().user
  return user ? `${useServerStore.getState().serverUrl}|${user.id}` : null
}
export const firstWorkoutKey = (account: string) => `lyftr.firstWorkout.${account}`

const DONE = 'done'

interface GuideStore {
  /** Whose steps these are: another account's are never shown. */
  account: string | null
  open: GuideStep[]
  load: () => Promise<void>
  dismiss: (step: GuideStep) => void
  end: () => void
}

export const useFirstWorkoutGuide = create<GuideStore>((set, get) => {
  const keep = (account: string, open: GuideStep[]) => {
    set({ account, open })
    storage.set(firstWorkoutKey(account), open.join(',') || DONE).catch(() => {})
  }
  return {
    account: null,
    open: [],
    load: async () => {
      const account = owner()
      if (!account) return
      if (get().account !== account) set({ account, open: [] })
      try {
        const stored = await storage.get(firstWorkoutKey(account))
        if (stored === DONE) return
        const userId = useAuthStore.getState().user?.id
        const waiting = useWorkoutOutbox.getState().entries.some((e) => e.user_id === userId)
        const first = !waiting && (await client.workoutAPI.list({ limit: 1 })).length === 0
        if (owner() !== account) return
        if (!first) return keep(account, [])
        // A step dismissed while this was asking stays dismissed.
        const left = (await storage.get(firstWorkoutKey(account))) ?? GUIDE_STEPS.join(',')
        if (owner() === account) set({ account, open: GUIDE_STEPS.filter((s) => left.split(',').includes(s)) })
      } catch {
        // Not knowing whether this is the first workout means no hints: the next one asks again.
      }
    },
    dismiss: (step) => {
      const { account, open } = get()
      if (account && open.includes(step)) keep(account, open.filter((s) => s !== step))
    },
    end: () => {
      const account = owner()
      if (account) keep(account, [])
    },
  }
})
