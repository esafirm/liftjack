import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'

const mockRouter = { back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), canGoBack: jest.fn(() => true) }
let mockGuard: { on: boolean; back: () => void } = { on: false, back: () => {} }
const mockRedirect = jest.fn()
jest.mock('expo-router', () => ({
  get router() { return mockRouter },
  Redirect: ({ href }: { href: string }) => { mockRedirect(href); return null },
  usePreventRemove: (on: boolean, back: () => void) => { mockGuard = { on, back }; return () => {} },
}))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}))
const mockLocale = jest.fn(() => 'de-DE')
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: mockLocale() }],
  getCalendars: () => [{ timeZone: 'UTC' }],
}))

import type { Exercise, UserSettings } from '@liftjack/shared'
import { client, useSettingsStore, useWorkoutSession } from '../../lib/liftjack'
import { OnboardingScreen } from './OnboardingScreen'

const update = jest.fn<Promise<void>, [Partial<UserSettings>]>()
const bySlugs = jest.spyOn(client.exerciseAPI, 'bySlugs')
const create = jest.spyOn(client.programAPI, 'create')
const press = (name: string, role: 'button' | 'radio' = 'button') => fireEvent.press(screen.getByRole(role, { name }))

beforeEach(() => {
  jest.clearAllMocks()
  mockLocale.mockReturnValue('de-DE')
  // The store's own update puts the server's answer back: onboarding is over from then on.
  update.mockImplementation(async () => {
    useSettingsStore.setState((s) => ({ settings: { ...s.settings, onboarded_at: '2026-01-01T00:00:00Z' } }))
  })
  useSettingsStore.setState((s) => ({
    loaded: true, loadFailed: false, fetch: jest.fn().mockResolvedValue(undefined), update,
    settings: { ...s.settings, onboarded_at: null },
  }))
  useWorkoutSession.setState({ session: null })
  bySlugs.mockImplementation(async (slugs) => slugs.map((slug, i) => ({ id: i + 1, slug, name: `The ${slug}` }) as unknown as Exercise))
  create.mockImplementation(async (body) => ({
    id: 9, name: body.name, created_at: '', current_day_index: 0,
    days: body.days.map((d: any, i: number) => ({ ...d, id: 100 + i, exercises: d.exercises.map((e: any) => ({ ...e, exercise: { id: e.exercise_id, name: 'x' } })) })),
  }) as never)
})

const answerAll = async () => {
  await press('Get stronger', 'radio')
  await press('Next')
  await press('Years', 'radio')
  await press('Next')
  await press('4', 'radio')
  await press('Next')
  await press('Full gym', 'radio')
  await press('Next')
}

it('asks four questions, then offers a program made from the answers', async () => {
  await render(<OnboardingScreen />)
  expect(screen.getByText('Step 1 of 4')).toBeTruthy()
  await answerAll()
  expect(await screen.findByText('Upper / lower')).toBeTruthy()
  expect(screen.getByText('Upper body A')).toBeTruthy()
  expect(screen.getByText('The barbell-bench-press')).toBeTruthy()
  // Nothing is sent before the person decides.
  expect(update).not.toHaveBeenCalled()
  expect(create).not.toHaveBeenCalled()
})

it('creates the program and starts its first day', async () => {
  await render(<OnboardingScreen />)
  await answerAll()
  await screen.findByText('Upper / lower')
  await press('Use this program')
  expect(await screen.findByText('Your program is ready')).toBeTruthy()
  expect(update).toHaveBeenCalledWith({ weight_unit: 'kg', onboarded: true })
  const body = create.mock.calls[0][0]
  expect(body.days).toHaveLength(4)
  expect(body.days[0].exercises[0].sets[0]).toMatchObject({ target_reps: 5, target_weight: 0 })
  // A finished onboarding must not send the person away from their new program.
  expect(mockRedirect).not.toHaveBeenCalled()

  await press('Start first workout')
  const { session } = useWorkoutSession.getState()
  expect(session).toMatchObject({ program_id: 9, program_day_id: 100 })
  expect(mockRouter.dismissTo).toHaveBeenCalledWith('/workouts/active')
})

it('lets every question be skipped', async () => {
  await render(<OnboardingScreen />)
  for (let i = 0; i < 4; i++) await press('Skip')
  expect(await screen.findByText('Full body C')).toBeTruthy()
  await press('Start empty')
  expect(update).toHaveBeenCalledWith({ weight_unit: 'kg', onboarded: true })
  expect(create).not.toHaveBeenCalled()
  expect(mockRouter.back).toHaveBeenCalled()
})

it('starts on pounds for American English, and takes the choice', async () => {
  mockLocale.mockReturnValue('en-US')
  await render(<OnboardingScreen />)
  await press('Skip setup')
  expect(update).toHaveBeenLastCalledWith({ weight_unit: 'lbs', onboarded: true })
})

it('goes back a question at a time, and leaves from the first', async () => {
  await render(<OnboardingScreen />)
  await press('Skip')
  expect(screen.getByText('Step 2 of 4')).toBeTruthy()
  await act(async () => mockGuard.back())
  expect(screen.getByText('Step 1 of 4')).toBeTruthy()
  expect(update).not.toHaveBeenCalled()
  await act(async () => mockGuard.back())
  expect(update).toHaveBeenCalledTimes(1)
  expect(mockRouter.back).toHaveBeenCalled()
  expect(mockGuard.on).toBe(false)
})

it('leaves even when the server does not take the skip', async () => {
  update.mockRejectedValue(new Error('offline'))
  await render(<OnboardingScreen />)
  await press('Skip setup')
  expect(mockRouter.back).toHaveBeenCalled()
})

it('says why a program was not created, and keeps the plan', async () => {
  create.mockRejectedValueOnce({ response: { status: 400, data: {} } })
  await render(<OnboardingScreen />)
  for (let i = 0; i < 4; i++) await press('Skip')
  await screen.findByText('Full body C')
  await press('Use this program')
  expect(await screen.findByText("Couldn't create your program")).toBeTruthy()
  await press('Use this program')
  expect(await screen.findByText('Your program is ready')).toBeTruthy()
})

it('offers a retry when the exercises do not load', async () => {
  bySlugs.mockRejectedValueOnce(new Error('offline'))
  await render(<OnboardingScreen />)
  for (let i = 0; i < 4; i++) await press('Skip')
  expect(await screen.findByText("Couldn't load the exercises")).toBeTruthy()
  await press('Try again')
  await waitFor(() => expect(screen.getByText('Full body C')).toBeTruthy())
})

it('is not shown to an account that was asked before, or on a server without it', async () => {
  for (const onboarded_at of ['2025-01-01T00:00:00Z', undefined]) {
    mockRedirect.mockClear()
    useSettingsStore.setState((s) => ({ settings: { ...s.settings, onboarded_at } }))
    const view = await render(<OnboardingScreen />)
    expect(mockRedirect).toHaveBeenCalledWith('/')
    await view.unmount()
  }
})
