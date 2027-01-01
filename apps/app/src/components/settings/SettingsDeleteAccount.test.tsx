import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'

let mockParams: Record<string, string> = {}
const mockSetParams = jest.fn()
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), canGoBack: () => false, setParams: (p: unknown) => mockSetParams(p) },
  useLocalSearchParams: () => mockParams,
}))
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native')
  return { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: View }
})
jest.mock('../../lib/google', () => ({ ...jest.requireActual('../../lib/google'), useGoogleOffered: () => true }))

import { client, useAuthStore, useSettingsStore } from '../../lib/lyftr'
import SettingsScreen from '../../../app/(tabs)/settings/index'

const user = { id: 1, email: 'sam@gmail.com', created_at: '2026-01-01T00:00:00Z' }
const confirmButton = () => screen.getAllByRole('button', { name: 'Delete account' }).at(-1)!
let remove: jest.SpyInstance

beforeEach(() => {
  mockParams = {}
  mockSetParams.mockReset()
  useSettingsStore.setState({ loaded: true, loadFailed: false, fetch: jest.fn().mockResolvedValue(undefined) })
  remove = jest.spyOn(client.userAPI, 'deleteAccount').mockResolvedValue({} as never)
})
afterEach(() => jest.restoreAllMocks())

describe('deleting an account (en-US)', () => {
  it('without a password opens on the way back from Google, ready to confirm', async () => {
    useAuthStore.setState({ user: { ...user, has_password: false }, isAuthenticated: true })
    mockParams = { google: 'ok' }
    await render(<SettingsScreen />)
    expect(screen.getByText('Delete account?')).toBeTruthy()
    expect(screen.queryByText('Continue with Google')).toBeNull()
    await act(async () => { await fireEvent.press(confirmButton()) })
    await waitFor(() => expect(remove).toHaveBeenCalledWith(''))
  })

  it('without a password asks for Google first', async () => {
    useAuthStore.setState({ user: { ...user, has_password: false }, isAuthenticated: true })
    await render(<SettingsScreen />)
    expect(screen.queryByText('Delete account?')).toBeNull()
    await fireEvent.press(screen.getByText('Delete account'))
    expect(screen.getByText('Continue with Google')).toBeTruthy()
    await fireEvent.press(confirmButton())
    expect(remove).not.toHaveBeenCalled()
  })

  it('with a password asks for it, and never opens by itself', async () => {
    useAuthStore.setState({ user: { ...user, has_password: true }, isAuthenticated: true })
    mockParams = { google: 'ok' }
    await render(<SettingsScreen />)
    expect(screen.queryByText('Delete account?')).toBeNull()
    await fireEvent.press(screen.getByText('Delete account'))
    expect(screen.queryByText('Continue with Google')).toBeNull()
    await fireEvent.changeText(screen.getByLabelText(/^Current password/), 'pw')
    await act(async () => { await fireEvent.press(confirmButton()) })
    await waitFor(() => expect(remove).toHaveBeenCalledWith('pw'))
  })
})
