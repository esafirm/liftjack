import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { blankSessionSet, i18n, type ActiveSession, type Workout } from '@liftjack/shared'
import { client, useAuthStore, useWorkoutSession } from '../../lib/liftjack'
import { useFirstWorkoutGuide } from '../../lib/firstWorkout'
import { finishWorkout } from '../../lib/finishWorkout'
import { FirstWorkoutHint } from './FirstWorkoutHint'

jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn(), replace: jest.fn() } }))
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))

const SET = /^Enter the weight and reps/
const REST = /^Your rest timer starts/
const FINISH = /^That was the last set/

const session = (client_id: string): ActiveSession => ({
  name: 'Day 1', started_at: new Date().toISOString(), tz_offset_minutes: 0, client_id,
  exercises: [{
    exercise_id: 1, exercise: { id: 1, name: 'Squat', muscle_group: 'legs' } as never, notes: '',
    sets: [blankSessionSet(1), blankSessionSet(2)],
  }],
})
const tick = (i: number) => act(async () => { useWorkoutSession.getState().completeSet(0, i) })
const start = (id: string) => act(async () => { useWorkoutSession.setState({ session: session(id) }) })
let list: jest.SpyInstance

beforeEach(async () => {
  await i18n.changeLanguage('en')
  await mockAsyncStorage.clear()
  useFirstWorkoutGuide.setState({ account: null, open: [] })
  useAuthStore.setState({ user: { id: 7 } as never })
  useWorkoutSession.getState().clearRest()
  useWorkoutSession.setState({ session: session('a') })
  list = jest.spyOn(client.workoutAPI, 'list').mockResolvedValue([])
})
afterEach(() => { jest.restoreAllMocks() })

it('shows each hint at its moment, and none after the first finished workout', async () => {
  const view = await render(<FirstWorkoutHint />)
  await waitFor(() => expect(screen.getByText(SET)).toBeTruthy())

  await tick(0)
  await act(async () => { useWorkoutSession.getState().startRest(90, 0, 0) })
  expect(screen.queryByText(SET)).toBeNull()
  expect(screen.getByText(REST)).toBeTruthy()

  await act(async () => { useWorkoutSession.getState().clearRest() })
  expect(screen.queryByText(REST)).toBeNull()
  await tick(1)
  expect(screen.getByText(FINISH)).toBeTruthy()

  jest.spyOn(client.workoutAPI, 'create').mockResolvedValue({ id: 5 } as Workout)
  await act(async () => { await finishWorkout() })
  // Even if that workout is deleted later and the list is empty again.
  await start('b')
  expect(screen.queryByText(SET)).toBeNull()
  expect(useFirstWorkoutGuide.getState().open).toEqual([])
  await view.unmount()
})

it('hides a dismissed hint for good and keeps the others', async () => {
  const view = await render(<FirstWorkoutHint gym />)
  await waitFor(() => expect(screen.getByText(/tap Complete set/)).toBeTruthy())
  await fireEvent.press(screen.getByLabelText('Hide this hint'))
  expect(screen.queryByText(SET)).toBeNull()
  await view.unmount()

  useFirstWorkoutGuide.setState({ account: null, open: [] })
  const again = await render(<FirstWorkoutHint gym />)
  await waitFor(() => expect(useFirstWorkoutGuide.getState().open).toEqual(['rest', 'finish']))
  await again.unmount()
})

it('shows nothing to someone with a workout, or when that could not be read', async () => {
  list.mockResolvedValueOnce([{ id: 1 } as Workout])
  const view = await render(<FirstWorkoutHint />)
  await waitFor(() => expect(list).toHaveBeenCalledTimes(1))
  expect(screen.queryByText(SET)).toBeNull()
  await view.unmount()

  await mockAsyncStorage.clear()
  list.mockRejectedValueOnce(new Error('offline'))
  const offline = await render(<FirstWorkoutHint />)
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2))
  expect(screen.queryByText(SET)).toBeNull()
  await offline.unmount()
})
