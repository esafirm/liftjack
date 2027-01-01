import { dayToInstant, entryAsLogged, uuidV4, type FoodLog, type FoodOutboxEntry, type LogOutboxEntry, type WeightOutboxEntry } from '@lyftr/shared'
import { flushOutbox, useAuthStore, useLogOutbox, useServerStore } from './lyftr'
import { runQueuedSave, SAVE_WAIT_MS, type QueuedSave } from './queuedSave'

// How a weigh-in or a food log is saved: written to the log outbox first, then the server
// gets the wait every queued save gets. The entry freezes what the person picked: the day
// (`logged_on`) and its instant never change after this, wherever the phone is when it uploads.
//
// `replaces` is "Edit and retry": the refused entry it came from. It is removed once the new
// one is held (or answered), and left alone when the save is refused again.
interface Common {
  day: string
  replaces?: string
}

const identity = () => {
  const userId = useAuthStore.getState().user?.id
  if (userId == null) throw new Error('not signed in')
  return { user_id: userId, server_url: useServerStore.getState().serverUrl }
}

const base = (day: string) => {
  const client_id = uuidV4()
  return { client_id, fields: { logged_at: dayToInstant(day), logged_on: day, client_id } }
}

const queued = () => ({ queued_at: new Date().toISOString(), attempts: 0, state: 'pending' as const })

async function save(entry: LogOutboxEntry, replaces?: string): Promise<QueuedSave<any>> {
  const outbox = useLogOutbox.getState()
  const saved = await runQueuedSave(outbox, entry)
  if (replaces && replaces !== entry.client_id) await outbox.remove(replaces).catch(() => {})
  return saved
}

// A day keeps one weigh-in. Unless the person said to replace it (`overwrite`), the server is told
// to ask: a day that already has one refuses this with weighInConflict, in the form while it is
// open, or later on the row of a weigh-in that waited on the phone.
export async function saveWeightLog({ weight, notes, day, replaces, overwrite = false }: Common & { weight: number; notes?: string; overwrite?: boolean }) {
  const { client_id, fields } = base(day)
  const entry: WeightOutboxEntry = {
    ...queued(),
    kind: 'weight.log',
    client_id,
    ...identity(),
    payload: { weight, notes: notes?.trim() ?? '', ...fields, ...(!overwrite && { on_conflict: 'ask' }) },
  }
  return save(entry, replaces)
}

const foodEntry = (food: Record<string, any>, meal: string, day: string): FoodOutboxEntry => {
  const { client_id, fields } = base(day)
  return {
    ...queued(),
    kind: 'food.log',
    client_id,
    ...identity(),
    payload: { ...food, meal, ...fields } as FoodOutboxEntry['payload'],
  }
}

export async function saveFoodLog({ food, meal, day, replaces }: Common & { food: Record<string, any>; meal: string }) {
  return save(foodEntry(food, meal, day), replaces)
}

// Logs these entries again on `day`, each in its meal and with its exact amount. All of them are
// on the phone before the first is sent, so a lost connection halfway loses none. `queued` says
// some had no answer in the wait one save gets: they upload themselves later.
export async function copyFood(logs: FoodLog[], day: string): Promise<{ queued: boolean }> {
  const outbox = useLogOutbox.getState()
  const entries = logs.map((e) => foodEntry(entryAsLogged(e), e.meal, day))
  const held: string[] = []
  try {
    for (const entry of entries) {
      await outbox.enqueue(entry)
      held.push(entry.client_id)
    }
  } catch (err) {
    for (const id of held) await outbox.remove(id).catch(() => {})
    throw err
  }
  const left = () => useLogOutbox.getState().entries.some((e) => held.includes(e.client_id))
  const send = async () => {
    const first = await flushOutbox(true)
    // A pass already under way when these were added does not know them.
    if (left() && !first?.stopped) await flushOutbox(true)
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const wait = new Promise<void>((resolve) => { timer = setTimeout(resolve, SAVE_WAIT_MS) })
  await Promise.race([send().catch(() => {}), wait]).finally(() => clearTimeout(timer))
  return { queued: left() }
}
