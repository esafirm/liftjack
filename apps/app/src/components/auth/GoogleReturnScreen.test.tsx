import { render, screen, waitFor } from '@testing-library/react-native'
import GoogleReturnScreen from '../../../app/(auth)/google'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
let mockParams: Record<string, string> = {}
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
const mockGoogle = jest.fn()
jest.mock('../../lib/liftjack', () => ({
  ...jest.requireActual('../../lib/liftjack'),
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ google: mockGoogle }),
  useThemeStore: (sel: (s: unknown) => unknown) => sel({ mode: 'light', toggle: jest.fn(), setMode: jest.fn() }),
}))

const refusal = (code: string) => ({ response: { status: 409, data: { error: 'server sentence', code } } })

beforeEach(() => {
  mockParams = { google: 'ok' }
  mockGoogle.mockReset().mockResolvedValue(undefined)
})

describe('back from Google (en-US)', () => {
  it('signs in by itself, once', async () => {
    await render(<GoogleReturnScreen />)
    await waitFor(() => expect(mockGoogle).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('button', { name: /Google/ })).toBeNull()
  })

  it.each([
    ['EMAIL_TAKEN', 'That email is already registered.'],
    ['REGISTRATION_CLOSED', 'Registration is closed on this server.'],
    ['GOOGLE_SIGN_IN_EXPIRED', 'That Google sign-in expired. Continue with Google again.'],
  ])('%s ends with the reason and another go', async (code, sentence) => {
    mockGoogle.mockRejectedValueOnce(refusal(code))
    await render(<GoogleReturnScreen />)
    await screen.findByText(sentence)
    expect(screen.getByText('Continue with Google')).toBeTruthy()
  })

  it.each([
    ['cancelled', 'Google was closed before it was done.'], ['failed', "Couldn't sign in with Google."],
  ])('%s at Google asks the server for nothing', async (google, sentence) => {
    mockParams = { google }
    await render(<GoogleReturnScreen />)
    expect(screen.getByText(sentence)).toBeTruthy()
    expect(mockGoogle).not.toHaveBeenCalled()
  })
})
