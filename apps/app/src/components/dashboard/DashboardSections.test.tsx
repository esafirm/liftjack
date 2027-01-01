import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'

const mockPush = jest.fn()
const mockNavigate = jest.fn()
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), navigate: (...a: unknown[]) => mockNavigate(...a), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useFocusEffect: () => {},
  usePathname: () => '/',
  useLocalSearchParams: () => ({}),
}))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native')
  return { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: View }
})
let mockInfo: object = { name: 'Liftjack', version: 'x', onboarding: true }
jest.mock('../../lib/lyftr', () => ({ ...jest.requireActual('../../lib/lyftr'), useServerInfo: () => mockInfo }))

import type { UserSettings } from '@lyftr/shared'
import { client, useSettingsStore, useWorkoutSession } from '../../lib/lyftr'
import Dashboard from '../../../app/(tabs)/index'
import SettingsScreen from '../../../app/(tabs)/settings/index'

const WORKOUT = { id: 1, name: 'Push', duration: 60, started_at: '2026-01-02T10:00:00Z', exercises: [] }
const settings = (over: Partial<UserSettings>) =>
  useSettingsStore.setState((s) => ({
    loaded: true, loadFailed: false, fetch: jest.fn().mockResolvedValue(undefined),
    settings: { ...s.settings, onboarded_at: '2026-01-01T00:00:00Z', hide_food: false, hide_weight: false, ...over },
  }))
const api = ({ workouts = [WORKOUT], programs = [] }: { workouts?: object[]; programs?: object[] } = {}) => {
  jest.spyOn(client.workoutAPI, 'list').mockResolvedValue(workouts as never)
  jest.spyOn(client.programAPI, 'list').mockResolvedValue(programs as never)
  jest.spyOn(client.statsAPI, 'year').mockResolvedValue({ workouts: 0 } as never)
}

beforeEach(() => { mockPush.mockClear(); mockInfo = { name: 'Liftjack', version: 'x', onboarding: true } })

const EXERCISE = { id: 1, name: 'Squat', muscle_group: 'quadriceps', secondary_muscles: ['glutes'], category: 'strength', equipment: 'barbell', description: '' }
const SETS = [1, 2, 3].map((set_number) => ({ id: set_number, set_number, target_reps: 5, target_weight: 100 }))
const PROGRAM = { id: 7, name: 'Strong', created_at: '', current_day_index: 0, days: [{ id: 9, order_index: 0, name: 'Lower A', is_rest_day: false, exercises: [{ id: 1, exercise_id: 1, rest_seconds: 120, exercise: EXERCISE, sets: SETS }] }] }

describe('Today', () => {
  afterEach(() => { useWorkoutSession.getState().cancelSession() })

  it('names the day that is due, and Start opens it', async () => {
    settings({}); api({ programs: [PROGRAM] })
    await render(<Dashboard />)
    expect(await screen.findByText('Lower A')).toBeTruthy()
    expect(screen.getByText('1 exercise, about 10 minutes')).toBeTruthy()
    await fireEvent.press(screen.getByText('Start'))
    expect(useWorkoutSession.getState().session).toMatchObject({ program_id: 7, program_day_id: 9 })
    expect(mockNavigate).toHaveBeenCalledWith('/workouts/active')
    // Under a live workout the same place resumes it.
    expect(await screen.findByText('Resume')).toBeTruthy()
    expect(screen.getByText('0 of 3 sets done')).toBeTruthy()
  })

  it('offers a program to someone without one, and a workout on a day off', async () => {
    settings({}); api()
    const view = await render(<Dashboard />)
    expect(await screen.findByText('Choose a program')).toBeTruthy()
    await view.unmount()

    api({ programs: [{ ...PROGRAM, days: [{ id: 1, order_index: 0, name: '', is_rest_day: true, exercises: [] }] }] })
    await render(<Dashboard />)
    expect(await screen.findByText('Nothing planned today')).toBeTruthy()
    expect(screen.getByText('Choose a workout')).toBeTruthy()
  })

  it('says the programs did not load rather than that there are none', async () => {
    settings({}); api()
    jest.spyOn(client.programAPI, 'list').mockRejectedValue(new Error('offline'))
    await render(<Dashboard />)
    expect(await screen.findByText("Couldn't load your programs")).toBeTruthy()
    expect(screen.queryByText('Choose a program')).toBeNull()
  })
})

describe('onboarding from Today', () => {
  it('opens once for a new account', async () => {
    settings({ onboarded_at: null }); api({ workouts: [] })
    await render(<Dashboard />)
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/onboarding'))
    expect(mockPush).toHaveBeenCalledTimes(1)
  })

  it('does not open for an account with a workout or a program, or on an older server', async () => {
    settings({ onboarded_at: null }); api()
    let view = await render(<Dashboard />)
    await screen.findByText('Choose a program')
    await view.unmount()

    api({ workouts: [], programs: [{ id: 1, name: 'P', days: [], current_day_index: 0, created_at: '' }] })
    view = await render(<Dashboard />)
    await screen.findByText('Nothing planned today')
    await view.unmount()

    api({ workouts: [] })
    mockInfo = { name: 'Liftjack', version: 'x' }
    await render(<Dashboard />)
    await screen.findByText('Choose a program')
    expect(mockPush).not.toHaveBeenCalled()
  })
})

describe('the switches in Settings', () => {
  it('send only what changed', async () => {
    settings({})
    const put = jest.spyOn(client.userAPI, 'updateSettings').mockImplementation(async (patch) => ({ ...useSettingsStore.getState().settings, ...patch }))
    await render(<SettingsScreen />)
    await fireEvent(screen.getByLabelText('Show food'), 'valueChange', false)
    await waitFor(() => expect(put).toHaveBeenCalledWith({ hide_food: true }))
    expect(useSettingsStore.getState().settings.hide_food).toBe(true)
  })

  it('go back and say so when the server does not take it', async () => {
    settings({})
    jest.spyOn(client.userAPI, 'updateSettings').mockRejectedValue(new Error('offline'))
    await render(<SettingsScreen />)
    await fireEvent(screen.getByLabelText('Show body weight'), 'valueChange', false)
    expect(await screen.findByText("Couldn't change what is shown")).toBeTruthy()
    expect(useSettingsStore.getState().settings.hide_weight).toBe(false)
  })

  it('are left out on a server without them', async () => {
    settings({ hide_food: undefined, hide_weight: undefined })
    await render(<SettingsScreen />)
    expect(screen.queryByText('Show food')).toBeNull()
  })
})
