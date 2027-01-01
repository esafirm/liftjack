import * as Localization from 'expo-localization'
import type { UserSettings } from '@lyftr/shared'

// Kilograms unless the phone is set to American English: what the first step starts on.
export const deviceWeightUnit = (): UserSettings['weight_unit'] =>
  Localization.getLocales()[0]?.languageTag === 'en-US' ? 'lbs' : 'kg'

// A new account that was never asked. Null means the server knows onboarding and it has not
// happened; a server without it sends no field at all. Anything already started (a workout, a
// program, an upload still waiting, a live session) means the account is not new, and a read that
// failed says nothing either way.
export const needsOnboarding = (s: {
  offered: boolean
  settingsLoaded: boolean
  onboardedAt: string | null | undefined
  dataLoaded: boolean
  workouts: number
  programs: number
  pending: number
  hasSession: boolean
}): boolean =>
  s.offered && s.settingsLoaded && s.onboardedAt === null && s.dataLoaded &&
  s.workouts === 0 && s.programs === 0 && s.pending === 0 && !s.hasSession
