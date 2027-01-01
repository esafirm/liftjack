import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { i18n, todayStr, type WeightLog } from '@lyftr/shared'
import { client, useAuthStore, useLogOutbox, useServerStore, useSettingsStore } from '../../lib/lyftr'
import { QuickWeighInSheet } from '../dashboard/QuickWeighInSheet'
import Weight from '../../../app/(tabs)/weight/index'

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
  useFocusEffect: () => {},
  usePathname: () => '/weight',
}))
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}))

const taken = { response: { status: 409, data: { error: 'That day is taken.', code: 'X', params: { existing_id: 4, existing_weight: 181.2 } } } }
const saved = { id: 4, weight: 180, logged_on: todayStr(), logged_at: `${todayStr()}T12:00:00Z` } as WeightLog
let log: jest.SpyInstance

beforeEach(async () => {
  await i18n.changeLanguage('en')
  await mockAsyncStorage.clear()
  useAuthStore.setState({ user: { id: 7 } as never, isAuthenticated: true })
  useServerStore.setState({ serverUrl: 'https://s.example' })
  useSettingsStore.setState(({ settings }) => ({ loaded: true, settings: { ...settings, weight_unit: 'lbs' } }) as never)
  useLogOutbox.setState({ entries: [], isHydrated: true })
  jest.spyOn(client.weightAPI, 'list').mockResolvedValue([])
  jest.spyOn(client.weightAPI, 'stats').mockResolvedValue({ total_entries: 0 } as never)
  jest.spyOn(useSettingsStore.getState(), 'fetch').mockResolvedValue(undefined as never)
  log = jest.spyOn(client.weightAPI, 'log').mockRejectedValueOnce(taken).mockResolvedValue(saved)
})
afterEach(() => { jest.restoreAllMocks() })

const QUESTION = /^Already logged on .+ \(181\.2 lbs?\)\. Replace it\?$/

it('the quick sheet asks before replacing a weigh-in the phone did not know of', async () => {
  const onSuccess = jest.fn()
  const view = await render(<QuickWeighInSheet open lastValue={180} lastLog={null} onClose={() => {}} onSuccess={onSuccess} onQueued={() => {}} />)
  await fireEvent.press(screen.getByText('Save'))
  await waitFor(() => expect(screen.getByText(QUESTION)).toBeTruthy())
  expect(onSuccess).not.toHaveBeenCalled()
  expect(log.mock.calls[0][0]).toMatchObject({ weight: 180, on_conflict: 'ask' })
  // Nothing is left waiting to upload behind the question.
  expect(useLogOutbox.getState().entries).toEqual([])

  await fireEvent.press(screen.getByText('Replace'))
  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(saved))
  expect(log.mock.calls[1][0].on_conflict).toBeUndefined()
  await view.unmount()
})

it('the weight field takes a comma and stops at the most the server stores', async () => {
  const view = await render(<Weight />)
  await waitFor(() => expect(screen.getByLabelText('Weight')).toBeTruthy())
  const field = () => screen.getByLabelText('Weight')
  await fireEvent.changeText(field(), '180,5')
  expect(field().props.value).toBe('180.5')
  await fireEvent.changeText(field(), '2000')
  await fireEvent.changeText(field(), '20005')
  expect(field().props.value).toBe('2000')
  await view.unmount()
})

it('the Weight page asks too, and Cancel sends nothing', async () => {
  const view = await render(<Weight />)
  await waitFor(() => expect(screen.getByLabelText('Weight')).toBeTruthy())
  await fireEvent.changeText(screen.getByLabelText('Weight'), '180')
  await fireEvent.press(screen.getByRole('button', { name: 'Log weight' }))
  await waitFor(() => expect(screen.getByText(QUESTION)).toBeTruthy())
  await fireEvent.press(screen.getByText('Cancel'))
  expect(screen.queryByText(QUESTION)).toBeNull()
  expect(log).toHaveBeenCalledTimes(1)
  await view.unmount()
})
