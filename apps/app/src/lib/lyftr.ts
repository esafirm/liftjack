// App-wide singletons: one API client + the Zustand stores, all bound to the mobile
// SecureStore/AsyncStorage adapter. Import these hooks anywhere in the app.
import * as Localization from 'expo-localization'
import { Platform } from 'react-native'
import {
  createClient,
  createUseRestTimer,
  createUseDisplayName,
  createAuthStore,
  createSettingsStore,
  createThemeStore,
  createLanguageStore,
  createWorkoutSession,
  createWorkoutOutbox,
  createLogOutbox,
  i18n,
  probeServer,
  useServerInfoFrom,
} from '@lyftr/shared'
import { storage } from './storage'
import { useWorkoutOutcome } from './workoutOutcome'

// The app is served by its own server. Queued work and the workout in progress carry the address they
// were made for, and this is it.
export const SERVER_URL = ''

export const client = createClient(storage, {
  // A failed refresh means the session is dead. Say that ONCE, in the one place that
  // owns it - the store - and let app/_layout.tsx's gate move the user. This used to
  // also call router.replace('/login') while leaving isAuthenticated true, so the gate
  // saw an authed user in the (auth) group and sent them back; the screens refetched, the
  // refresh failed again, and the two bounced until React threw "Maximum update depth
  // exceeded" and the app stopped answering presses until it was force-quit (#145).
  //
  // Fire-and-forget because this runs inside an axios interceptor, which cannot await.
  // logout() clears the same storage keys the interceptor already cleared, which is
  // harmless, and flips isAuthenticated - the part that was missing.
  onAuthFailure: () => {
    void useAuthStore.getState().logout()
  },
  getLocale: () => i18n.resolvedLanguage,
  // Any answer from the server is the cue that queued workouts can try again.
  onReachable: () => { void flushOutbox() },
})

export const useAuthStore = createAuthStore(client, storage)
// Ask the OS, not Intl: Hermes doesn't expose the device zone to JavaScript, so a
// polyfilled Intl.DateTimeFormat().resolvedOptions().timeZone reports "UTC" on
// every phone — which would look like the feature worked while doing nothing.
const detectTimezone = () => Localization.getCalendars()[0]?.timeZone ?? null

export const useSettingsStore = createSettingsStore(client, storage, detectTimezone)
// Settings belong to an account. Without this, signing out and in as someone else kept the
// first account's unit and display name until the app restarted, because fetch() is a no-op
// once loaded — and the year recap drew that other person's name on an image made to share.
useAuthStore.subscribe((now, before) => {
  const left = before.isAuthenticated && !now.isAuthenticated
  const switched = !!before.user && !!now.user && before.user.id !== now.user.id
  if (left || switched) useSettingsStore.getState().reset()
})
// Light-first on mobile, dark-first on web (per product; the old web app defaulted to dark, and
// index.html paints that dark surface before JS runs). The stored 'theme' key wins on both.
export const useThemeStore = createThemeStore(storage, Platform.OS === 'web' ? 'dark' : 'light')
// Raw device tags only; shared resolveLanguage() decides which supported language they mean.
const detectLanguages = () => Localization.getLocales().map((l) => l.languageTag)
export const useLanguageStore = createLanguageStore(storage, detectLanguages)
// Workout session state (active workout + gym UI position) — device-local via
// AsyncStorage; rest-timer state is in-memory only (see the store).
//
// A session belongs to the account that started it: the same one the outboxes key on.
// Unknown (not hydrated yet) or signed out is null, which the store reads as "change nothing".
export const useWorkoutSession = createWorkoutSession(storage, {
  owner: () => {
    const auth = useAuthStore.getState()
    if (!auth.isHydrated || !auth.isAuthenticated || !auth.user) return null
    return { user_id: auth.user.id, server_url: SERVER_URL }
  },
})
// The pending toast goes too: its "Tap to undo" holds the last account's discarded workout.
const followAccount = () => {
  useWorkoutOutcome.getState().clear()
  void useWorkoutSession.getState().syncOwner()
}
useAuthStore.subscribe((now, before) => {
  if (now.isHydrated !== before.isHydrated || now.isAuthenticated !== before.isAuthenticated || now.user?.id !== before.user?.id) followAccount()
})

// Rest-timer state derived from the session store above. Logic in @lyftr/shared.
export const useRestTimer = createUseRestTimer(useWorkoutSession)

export const useDisplayName = createUseDisplayName(useSettingsStore, useAuthStore)

// The server's /info: its version, and whether it takes new accounts.
export const useServerInfo = () => useServerInfoFrom(probeServer)

// Finished workouts that have not reached the server yet. The store never signs anyone out
// and sends through `client` only; this binding names who is signed in and which server the
// app points at, and shows the saved/PR toast when an upload lands after Finish gave up waiting.
export const useWorkoutOutbox = createWorkoutOutbox(storage, {
  send: async (payload) => {
    const created = await client.workoutAPI.create(payload)
    useWorkoutOutcome.getState().setOutcome({ kind: 'saved', workoutId: created.id, progression: created.progression })
    return created
  },
  probe: probeServer,
  identity: () => ({ userId: useAuthStore.getState().user?.id ?? null, serverUrl: SERVER_URL }),
})

// Weigh-ins and food logs saved with no answer from the server: a queue of their own (see
// createLogOutbox). One send per kind; the payload was frozen at save, day included.
// This binding is the only caller of weightAPI.log / foodAPI.log (logSave.guard.test.ts).
export const useLogOutbox = createLogOutbox(storage, {
  send: (entry) => (entry.kind === 'weight.log' ? client.weightAPI.log(entry.payload) : client.foodAPI.log(entry.payload)),
  probe: probeServer,
  identity: () => ({ userId: useAuthStore.getState().user?.id ?? null, serverUrl: SERVER_URL }),
})

// The one way the app asks the outboxes to try now (triggers, pull-to-refresh, Upload now).
// Safe to call at any time: signed out or empty it returns without a request, and a flush
// already running is shared. Workouts go first, then logs; the result is the workouts' unless
// they had nothing to say, so the backoff reads whichever queue is still failing.
export const flushOutbox = async (manual = false) => {
  if (!useAuthStore.getState().isAuthenticated) return null
  const workouts = await useWorkoutOutbox.getState().flush({ manual }).catch(() => null)
  const logs = await useLogOutbox.getState().flush({ manual }).catch(() => null)
  if (!workouts || !logs) return workouts ?? logs
  return {
    sent: workouts.sent + logs.sent,
    rejected: workouts.rejected + logs.rejected,
    stopped: workouts.stopped ?? logs.stopped,
  }
}

// Becoming signed in (login, or the stored session restored) is a trigger of its own.
useAuthStore.subscribe((now, before) => {
  if (now.isAuthenticated && !before.isAuthenticated) void flushOutbox()
})
