import { useLocalSearchParams } from 'expo-router'

/** Where the server sends the browser after Google: apps/api/src/google.ts has the page of each. */
export type GoogleReturn = 'signin' | 'delete'

/** Leaves the app for Google, through the server. */
export const goToGoogle = (to: GoogleReturn) => window.location.assign(`/api/v1/auth/google/start?to=${to}`)

/** How the visit to Google went, on the page it came back to. `expired` is ours: it went well, too long ago. */
export type GoogleOutcome = 'ok' | 'cancelled' | 'failed' | 'expired'
export function useGoogleOutcome(): GoogleOutcome | undefined {
  return useLocalSearchParams<{ google?: GoogleOutcome }>().google
}
