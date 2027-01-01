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

import { client, useAuthStore, useSettingsStore } from '../../lib/liftjack'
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
  it('opens on the way back from Google, ready to confirm', async () => {
    useAuthStore.setState({ user: user, isAuthenticated: true })
    mockParams = { google: 'ok' }
    await render(<SettingsScreen />)
    expect(screen.getByText('Delete account?')).toBeTruthy()
    expect(screen.queryByText('Continue with Google')).toBeNull()
    await act(async () => { await fireEvent.press(confirmButton()) })
    await waitFor(() => expect(remove).toHaveBeenCalled())
  })

  it('asks for Google first', async () => {
    useAuthStore.setState({ user: user, isAuthenticated: true })
    await render(<SettingsScreen />)
    expect(screen.queryByText('Delete account?')).toBeNull()
    await fireEvent.press(screen.getByText('Delete account'))
    expect(screen.getByText('Continue with Google')).toBeTruthy()
    await fireEvent.press(confirmButton())
    expect(remove).not.toHaveBeenCalled()
  })

  it('asks for Google again when that was too long ago', async () => {
    useAuthStore.setState({ user, isAuthenticated: true })
    mockParams = { google: 'ok' }
    remove.mockRejectedValueOnce({ response: { status: 403, data: { code: 'GOOGLE_CONFIRM_REQUIRED' } } })
    await render(<SettingsScreen />)
    await act(async () => { await fireEvent.press(confirmButton()) })
    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ google: 'expired' }))
    mockParams = { google: 'expired' }
    await screen.rerender(<SettingsScreen />)
    expect(screen.getByText('That was too long ago. Confirm again.')).toBeTruthy()
  })
})
