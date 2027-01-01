import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import GoogleReturnScreen from '../../../app/(auth)/google'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
let mockParams: Record<string, string> = {}
jest.mock('expo-router', () => {
  const { Text } = require('react-native')
  return { Link: ({ children }: any) => <Text>{children}</Text>, useLocalSearchParams: () => mockParams }
})
jest.mock('../AuthScaffold', () => {
  const { Text, View } = require('react-native')
  return { AuthScaffold: ({ heading, subtitle, children }: any) => <View><Text>{heading}</Text><Text>{subtitle}</Text>{children}</View> }
})
const mockGoogle = jest.fn()
let mockInfo: Record<string, unknown> = {}
jest.mock('../../lib/lyftr', () => ({
  ...jest.requireActual('../../lib/lyftr'),
  useServerInfo: () => mockInfo,
  refreshServerInfo: jest.fn(async () => {}),
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ google: mockGoogle }),
  useThemeStore: (sel: (s: unknown) => unknown) => sel({ mode: 'light', toggle: jest.fn(), setMode: jest.fn() }),
}))

const refusal = (code: string, params?: object) => ({ response: { status: 409, data: { error: 'server sentence', code, params } } })
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

beforeEach(() => {
  mockParams = { google: 'ok' }
  mockInfo = {}
  mockGoogle.mockReset().mockResolvedValue(undefined)
})

describe('back from Google (en-US)', () => {
  it('signs in by itself, once', async () => {
    await render(<GoogleReturnScreen />)
    await waitFor(() => expect(mockGoogle).toHaveBeenCalledTimes(1))
    expect(mockGoogle).toHaveBeenCalledWith({})
  })

  it('asks for the password of the account that has the address, and says when it is wrong', async () => {
    mockGoogle.mockRejectedValueOnce(refusal('GOOGLE_ACCOUNT_EXISTS', { email: 'sam@gmail.com' }))
      .mockRejectedValueOnce(refusal('INVALID_CREDENTIALS'))
    await render(<GoogleReturnScreen />)
    await screen.findByText('Connect Google')
    expect(screen.getByText('sam@gmail.com already has an account here. Enter its password to connect it to Google.')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()

    await press('Connect and sign in')
    expect(screen.getByText('Enter your password')).toBeTruthy()
    expect(mockGoogle).toHaveBeenCalledTimes(1)

    await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong')
    await press('Connect and sign in')
    await screen.findByText('Invalid email or password.')
    await fireEvent.changeText(screen.getByLabelText('Password'), 'right')
    await press('Connect and sign in')
    await waitFor(() => expect(mockGoogle).toHaveBeenLastCalledWith({ password: 'right' }))
  })

  it('asks a new account for the invite code and the agreement', async () => {
    mockInfo = { invite_required: true, terms_url: 'https://t.example', privacy_url: 'https://p.example' }
    mockGoogle.mockRejectedValueOnce(refusal('INVITE_CODE_INVALID'))
    await render(<GoogleReturnScreen />)
    await fireEvent.changeText(await screen.findByLabelText('Invite code'), ' iron ')
    await fireEvent.press(screen.getByRole('checkbox'))
    await press('Create account')
    await waitFor(() => expect(mockGoogle).toHaveBeenLastCalledWith({ invite_code: 'iron', consent: true }))
  })

  it.each([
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
