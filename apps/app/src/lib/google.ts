import { Platform } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { googleSignIn } from '@lyftr/shared'
import { useServerInfo, useServerStore } from './lyftr'

/** Where the server sends the browser after Google: apps/api/src/google.ts has the page of each. */
export type GoogleReturn = 'signin' | 'password' | 'email' | 'delete'

/** Leaves the app for Google, through the server. */
export const goToGoogle = (to: GoogleReturn) => window.location.assign(`/api/v1/auth/google/start?to=${to}`)

/** The server keeps who came back from Google in a cookie, so this works on its own pages only. */
export function useGoogleOffered(): boolean {
  const info = useServerInfo()
  const serverUrl = useServerStore((s) => s.serverUrl)
  return Platform.OS === 'web' && serverUrl === '' && googleSignIn(info)
}

/** How the visit to Google went, on the page it came back to. `expired` is ours: it went well, too long ago. */
export type GoogleOutcome = 'ok' | 'cancelled' | 'failed' | 'expired'
export function useGoogleOutcome(): GoogleOutcome | undefined {
  return useLocalSearchParams<{ google?: GoogleOutcome }>().google
}
