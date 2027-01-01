import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import ChangePasswordScreen from '../../../app/(tabs)/settings/password'
import ChangeEmailScreen from '../../../app/(tabs)/settings/email'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
let mockParams: Record<string, string> = {}
const mockSetParams = jest.fn()
jest.mock('expo-router', () => ({
  router: { canGoBack: () => false, navigate: jest.fn(), setParams: (p: unknown) => mockSetParams(p) },
  useLocalSearchParams: () => mockParams,
}))
let mockOffered = true
jest.mock('../../lib/google', () => ({ ...jest.requireActual('../../lib/google'), useGoogleOffered: () => mockOffered }))
const mockChangePassword = jest.fn()
const mockChangeEmail = jest.fn()
let mockHasPassword: boolean | undefined
jest.mock('../../lib/lyftr', () => ({
  ...jest.requireActual('../../lib/lyftr'),
  useAuthStore: (sel: (s: unknown) => unknown) => sel({
    user: { id: 1, email: 'sam@gmail.com', has_password: mockHasPassword }, changePassword: mockChangePassword, changeEmail: mockChangeEmail,
  }),
  useThemeStore: (sel: (s: unknown) => unknown) => sel({ mode: 'light', toggle: jest.fn(), setMode: jest.fn() }),
}))

beforeEach(() => {
  mockParams = {}
  mockHasPassword = false
  mockOffered = true
  mockSetParams.mockReset()
  mockChangePassword.mockReset().mockResolvedValue(undefined)
  mockChangeEmail.mockReset().mockResolvedValue({ email: 'new@example.com' })
})

const google = () => screen.queryByText('Continue with Google')
const field = (label: string | RegExp) => screen.getByLabelText(label)

describe('an account without a password (en-US)', () => {
  it('sets its first one after Google, and is not asked for a current one', async () => {
    await render(<ChangePasswordScreen />)
    expect(screen.getByText('Set a password')).toBeTruthy()
    expect(google()).toBeTruthy()
    expect(screen.queryByLabelText(/^New password/)).toBeNull()

    mockParams = { google: 'ok' }
    await screen.rerender(<ChangePasswordScreen />)
    expect(google()).toBeNull()
    expect(screen.queryByLabelText(/^Current password/)).toBeNull()
    await fireEvent.changeText(field(/^New password/), 'a long password')
    await fireEvent.changeText(field(/^Confirm new password/), 'a long password')
    await fireEvent.press(screen.getByRole('button', { name: 'Set a password' }))
    await waitFor(() => expect(mockChangePassword).toHaveBeenCalledWith('', 'a long password'))
  })

  it('goes back to Google when that was too long ago', async () => {
    mockParams = { google: 'ok' }
    mockChangeEmail.mockRejectedValueOnce({ response: { status: 403, data: { code: 'GOOGLE_CONFIRM_REQUIRED' } } })
    await render(<ChangeEmailScreen />)
    await fireEvent.changeText(field(/^New email/), 'new@example.com')
    await fireEvent.press(screen.getByRole('button', { name: 'Update email' }))
    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ google: 'expired' }))
    mockParams = { google: 'expired' }
    await screen.rerender(<ChangeEmailScreen />)
    expect(screen.getByText('That was too long ago. Confirm again.')).toBeTruthy()
    expect(google()).toBeTruthy()
  })

  it('says where to go when Google is not on offer here', async () => {
    mockOffered = false
    await render(<ChangePasswordScreen />)
    expect(google()).toBeNull()
    expect(screen.getByText(/Open this server's website/)).toBeTruthy()
  })

  it.each([true, undefined])('one with a password (has_password %s) is asked for it as before', async (has) => {
    mockHasPassword = has
    mockParams = { google: 'ok' }
    await render(<ChangePasswordScreen />)
    expect(google()).toBeNull()
    expect(field(/^Current password/)).toBeTruthy()
  })
})
