import { needsOnboarding } from './onboarding'

const fresh = { offered: true, settingsLoaded: true, onboardedAt: null, dataLoaded: true, workouts: 0, programs: 0, pending: 0, hasSession: false }

it('is for a new account that was not asked yet', () => {
  expect(needsOnboarding(fresh)).toBe(true)
  expect(needsOnboarding({ ...fresh, onboardedAt: '2026-01-01T00:00:00Z' })).toBe(false)
})

it('never stands in front of anyone who has started', () => {
  expect(needsOnboarding({ ...fresh, workouts: 1 })).toBe(false)
  expect(needsOnboarding({ ...fresh, programs: 1 })).toBe(false)
  expect(needsOnboarding({ ...fresh, pending: 1 })).toBe(false)
  expect(needsOnboarding({ ...fresh, hasSession: true })).toBe(false)
})

it('waits for what it has to know, and needs a server that offers it', () => {
  expect(needsOnboarding({ ...fresh, settingsLoaded: false })).toBe(false)
  expect(needsOnboarding({ ...fresh, dataLoaded: false })).toBe(false)
  expect(needsOnboarding({ ...fresh, offered: false })).toBe(false)
  expect(needsOnboarding({ ...fresh, onboardedAt: undefined })).toBe(false)
})
