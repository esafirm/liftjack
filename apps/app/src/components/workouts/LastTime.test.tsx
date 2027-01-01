import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { blankSessionSet, i18n, type ActiveSession, type ExerciseSummary } from '@liftjack/shared'
import { client, useSettingsStore, useWorkoutSession } from '../../lib/liftjack'
import { ActiveExerciseCard } from './ActiveExerciseCard'
import { GymModeWorkout } from './GymModeWorkout'

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
  usePathname: () => '/workouts/active',
}))
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}))
jest.mock('@liftjack/shared', () => ({
  ...jest.requireActual('@liftjack/shared'),
  useServerInfoFor: () => ({ exercise_history: true }),
}))

const session = (): ActiveSession => ({
  name: 'Day 1', started_at: new Date().toISOString(), tz_offset_minutes: 0, client_id: 'a',
  exercises: [{
    exercise_id: 1, notes: '',
    exercise: { id: 1, name: 'Bench Press', muscle_group: 'chest', secondary_muscles: [], category: 'strength', equipment: 'barbell' } as never,
    sets: [1, 2, 3].map((n) => ({ ...blankSessionSet(n), target_reps: 10, actual_reps: 10 })),
  }],
})
const last = [{ weight: 100, reps: 8 }, { weight: 110.25, reps: 6 }]
const noop = () => {}

beforeEach(async () => {
  await i18n.changeLanguage('en')
  useSettingsStore.setState(({ settings }) => ({ settings: { ...settings, weight_unit: 'lbs', rest_enabled: true } }))
})

it('list: shows last time beside each set and logs an untouched one', async () => {
  const onRepeatSet = jest.fn()
  const ex = session().exercises[0]
  ex.sets[1] = { ...ex.sets[1], actual_weight: 50 }
  const view = await render(
    <ActiveExerciseCard
      index={0} ex={ex} isActive isLast wUnit="lb" weightUnit="lbs" lastTime={last} onRepeatSet={onRepeatSet}
      onCardLayout={noop} onRemoveExercise={noop} onNotesChange={noop} onAddSet={noop} onRemoveSet={noop} onSetWarmup={noop}
      onSetRpe={noop} onUpdateSet={noop} onCompleteSet={noop} onJumpToExercise={noop} onRequestFinish={noop}
    />,
  )
  expect(screen.getByText('Last time 100 lb × 8')).toBeTruthy()
  // A weight is typed on set 2, so its numbers stay as a reference only.
  expect(screen.getByText(/^Last time 110.3 lb × 6$/)).toBeTruthy()
  expect(screen.getAllByText('Log the same')).toHaveLength(1)
  await fireEvent.press(screen.getByLabelText('Last time 100 lb × 8. Log the same, set 1, Bench Press'))
  expect(onRepeatSet).toHaveBeenCalledWith(0, 0, last[0])
  await view.unmount()
})

it('gym mode: logs last time\'s exact numbers, starts the rest and moves on', async () => {
  const getSummary = jest.spyOn(client.exerciseAPI, 'getSummary').mockResolvedValue({ last: { sets: last } } as unknown as ExerciseSummary)
  useWorkoutSession.setState({ session: session(), gymPhase: 'exercise', gymExIdx: 0, gymSetIdx: 1 })
  const view = await render(<GymModeWorkout />)
  await waitFor(() => expect(screen.getByText('Log the same')).toBeTruthy())
  await fireEvent.press(screen.getByText('Log the same'))
  const state = useWorkoutSession.getState()
  expect(state.session!.exercises[0].sets[1]).toMatchObject({ actual_weight: 110.25, actual_reps: 6, completed: true })
  expect(state.restSetIdx).toBe(1)
  expect(state.gymSetIdx).toBe(2)
  // Nothing was done on a third set last time.
  expect(screen.queryByText(/^Last time/)).toBeNull()
  expect(getSummary).toHaveBeenCalledTimes(1)
  await act(async () => { useWorkoutSession.getState().cancelSession() })
  await view.unmount()
})
