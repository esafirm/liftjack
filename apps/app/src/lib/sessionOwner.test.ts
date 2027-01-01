import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)

import { useAuthStore, useWorkoutSession } from './liftjack'
import { useWorkoutOutcome } from './workoutOutcome'

const user = (id: number) => ({ id, email: `u${id}@local.test` }) as never
const settle = () => new Promise<void>((r) => setTimeout(r, 0))
const ex = [{ exercise_id: 1, exercise: { id: 1, name: 'Bench' }, sets: [] }] as never

const signIn = async (id: number) => {
  useAuthStore.setState({ isAuthenticated: true, user: user(id) })
  await settle()
}

describe('a workout in progress follows the account that started it', () => {
  beforeEach(async () => {
    await mockAsyncStorage.clear()
    useWorkoutSession.getState().cancelSession()
    useAuthStore.setState({ isHydrated: true, isAuthenticated: false, user: null })
    useWorkoutSession.setState({ isHydrated: true })
    await settle()
  })

  it('sign-out keeps the workout', async () => {
    await signIn(1)
    useWorkoutSession.getState().startSession('Push', ex)
    useAuthStore.setState({ isAuthenticated: false, user: null })
    await settle()
    expect(useWorkoutSession.getState().session?.name).toBe('Push')
  })

  it('another account signing in does not see it', async () => {
    await signIn(1)
    useWorkoutSession.getState().startSession('Push', ex)
    useAuthStore.setState({ isAuthenticated: false, user: null })
    await signIn(2)
    expect(useWorkoutSession.getState().session).toBeNull()
  })

  it('the first account gets it back', async () => {
    await signIn(1)
    useWorkoutSession.getState().startSession('Push', ex)
    useAuthStore.setState({ isAuthenticated: false, user: null })
    await signIn(2)
    useAuthStore.setState({ isAuthenticated: false, user: null })
    await signIn(1)
    await settle()
    expect(useWorkoutSession.getState().session?.name).toBe('Push')
  })

  it('nothing moves until auth is hydrated', async () => {
    await signIn(1)
    useWorkoutSession.getState().startSession('Push', ex)
    useAuthStore.setState({ isHydrated: false })
    useAuthStore.setState({ user: user(2) })
    await useWorkoutSession.getState().syncOwner()
    expect(useWorkoutSession.getState().session?.name).toBe('Push')
    useAuthStore.setState({ isHydrated: true, user: user(1) })
  })

  it('an undo toast left by one account cannot restore its workout for the next', async () => {
    await signIn(1)
    useWorkoutSession.getState().startSession('Push', ex)
    const discarded = useWorkoutSession.getState().session!
    useWorkoutSession.getState().cancelSession()
    useWorkoutOutcome.getState().setOutcome({ kind: 'discarded', session: discarded })
    useAuthStore.setState({ isAuthenticated: false, user: null })
    await signIn(2)
    expect(useWorkoutOutcome.getState().outcome).toBeNull()
    useWorkoutSession.getState().restoreSession(discarded)
    expect(useWorkoutSession.getState().session).toBeNull()
  })
})
