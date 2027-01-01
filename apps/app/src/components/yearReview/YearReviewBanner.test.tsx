import { Text } from 'react-native'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { BANNER_WAIT_MS, YearReviewBanner, useYearReviewBanner } from './YearReviewBanner'

// The dashboard's use: hold the skeleton while pending, then draw the banner with the content.
function Host() {
  const state = useYearReviewBanner()
  return state.pending ? <Text>skeleton</Text> : <><YearReviewBanner state={state} /><Text>content</Text></>
}

const mockPush = jest.fn()
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a) } }))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))


const mockStore = new Map<string, string>()
let mockGetFails = false
jest.mock('../../lib/storage', () => ({
  storage: {
    get: async (k: string) => { if (mockGetFails) throw new Error('boom'); return mockStore.get(k) ?? null },
    set: async (k: string, v: string) => { mockStore.set(k, v) },
    remove: async (k: string) => { mockStore.delete(k) },
  },
}))

let mockWorkouts = 12
const mockYear = jest.fn(async (_year?: number) => ({ workouts: mockWorkouts }))
jest.mock('../../lib/liftjack', () => ({
  ...jest.requireActual('../../lib/liftjack'),
  client: { statsAPI: { year: (y?: number) => mockYear(y) } },
}))

let mockToday = '2026-12-03'
jest.mock('@liftjack/shared', () => ({ ...jest.requireActual('@liftjack/shared'), todayStr: () => mockToday }))

beforeEach(() => {
  mockPush.mockClear()
  mockStore.clear()
  mockGetFails = false
  mockToday = '2026-12-03'
  mockWorkouts = 12
  mockYear.mockClear()
})

describe('YearReviewBanner (en-US)', () => {
  it('shows in December and opens the recap', async () => {
    const { findByText, getByRole } = await render(<Host />)
    expect(await findByText('Your 2026 in Liftjack is ready')).toBeTruthy()
    fireEvent.press(getByRole('button', { name: /Your 2026/ }))
    expect(mockPush).toHaveBeenCalledWith('/year-review')
  })

  it('names January for the year just ended', async () => {
    mockToday = '2027-01-10'
    const { findByText } = await render(<Host />)
    expect(await findByText('Your 2026 in Liftjack is ready')).toBeTruthy()
  })

  it('stays away outside the window', async () => {
    mockToday = '2026-06-10'
    const a = await render(<Host />)
    await waitFor(() => expect(a.queryByText('content')).toBeTruthy())
    expect(a.queryByText(/is ready/)).toBeNull()
  })

  it('stays away for an account with no workouts that year, and asks for the recap year', async () => {
    mockWorkouts = 0
    const { findByText, queryByText } = await render(<Host />)
    expect(await findByText('content')).toBeTruthy()
    expect(queryByText(/is ready/)).toBeNull()
    expect(mockYear).toHaveBeenCalledWith(2026)
  })

  it('asks nothing when the banner cannot show', async () => {
    mockStore.set('lyftr.yearReview.dismissed.2026', '1')
    const b = await render(<Host />)
    await waitFor(() => expect(b.queryByText('content')).toBeTruthy())
    mockToday = '2026-06-10'
    await render(<Host />)
    expect(mockYear).not.toHaveBeenCalled()
  })

  it('stays away when the count cannot be read', async () => {
    mockYear.mockRejectedValueOnce(new Error('boom'))
    const { findByText, queryByText } = await render(<Host />)
    expect(await findByText('content')).toBeTruthy()
    expect(queryByText(/is ready/)).toBeNull()
  })

  it('dismisses for the year and stays dismissed', async () => {
    const first = await render(<Host />)
    fireEvent.press(await first.findByRole('button', { name: 'Hide' }))
    await waitFor(() => expect(first.queryByText('content')).toBeTruthy())
    expect(first.queryByText(/is ready/)).toBeNull()
    expect(mockStore.get('lyftr.yearReview.dismissed.2026')).toBe('1')
    await first.unmount()
    const again = await render(<Host />)
    await waitFor(() => expect(again.queryByText('content')).toBeTruthy())
    expect(again.queryByText(/is ready/)).toBeNull()
  })

  it('shows when storage cannot be read', async () => {
    mockGetFails = true
    const { findByText } = await render(<Host />)
    expect(await findByText('Your 2026 in Liftjack is ready')).toBeTruthy()
  })

  it('does not hold the page outside the season', async () => {
    mockToday = '2026-06-15'
    const { getByText } = await render(<Host />)
    expect(getByText('content')).toBeTruthy()
  })

  it('hides the banner when the count is slower than the wait', async () => {
    jest.useFakeTimers()
    try {
      mockYear.mockImplementationOnce(() => new Promise(() => {}))
      const { findByText, queryByText } = await render(<Host />)
      await act(async () => { jest.advanceTimersByTime(BANNER_WAIT_MS + 10) })
      expect(await findByText('content')).toBeTruthy()
      expect(queryByText(/is ready/)).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  it('shows the banner when a slow count above zero arrives after the wait', async () => {
    jest.useFakeTimers()
    try {
      let resolve: (v: { workouts: number }) => void = () => {}
      mockYear.mockImplementationOnce(() => new Promise((r) => { resolve = r }))
      const { findByText, queryByText } = await render(<Host />)
      await act(async () => { jest.advanceTimersByTime(BANNER_WAIT_MS + 10) })
      expect(await findByText('content')).toBeTruthy()
      expect(queryByText(/is ready/)).toBeNull()
      await act(async () => { resolve({ workouts: 7 }) })
      expect(await findByText('Your 2026 in Liftjack is ready')).toBeTruthy()
    } finally {
      jest.useRealTimers()
    }
  })

  it('keeps it hidden when a slow count is zero or fails', async () => {
    jest.useFakeTimers()
    try {
      let resolve: (v: { workouts: number }) => void = () => {}
      mockYear.mockImplementationOnce(() => new Promise((r) => { resolve = r }))
      const a = await render(<Host />)
      await act(async () => { jest.advanceTimersByTime(BANNER_WAIT_MS + 10) })
      await act(async () => { resolve({ workouts: 0 }) })
      expect(a.queryByText(/is ready/)).toBeNull()
      a.unmount()
      let reject: (e: Error) => void = () => {}
      mockYear.mockImplementationOnce(() => new Promise((_, r) => { reject = r }))
      const b = await render(<Host />)
      await act(async () => { jest.advanceTimersByTime(BANNER_WAIT_MS + 10) })
      await act(async () => { reject(new Error('boom')) })
      expect(b.queryByText(/is ready/)).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })
})
