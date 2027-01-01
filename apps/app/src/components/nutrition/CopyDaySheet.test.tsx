import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { i18n, type FoodLog, type FoodOutboxEntry } from '@lyftr/shared'
import * as lyftr from '../../lib/lyftr'
import { CopyDaySheet } from './CopyDaySheet'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
}))
// The reachability probe behind a flush: the server answers and dedups.
jest.mock('@lyftr/shared', () => ({
  ...jest.requireActual('@lyftr/shared'),
  testServerConnection: jest.fn(async () => ({ ok: true, info: { log_client_id: true } })),
}))

const { client, useAuthStore, useLogOutbox, useServerStore } = lyftr
const URL = 'https://s.example'
// A third of a serving, with figures no 0.1 rounding would give back.
const oats = {
  id: 3, name: 'Oats', brand: 'B', meal: 'breakfast', calories: 126.67, protein: 4.33, carbs: 22.25, fat: 2.31, fiber: 3.37,
  servings: 1 / 3, serving_quantity: 100, serving_unit: 'g', logged_on: '2026-12-07', logged_at: '2026-12-07T09:00:00Z',
} as FoodLog
const waiting = (id: string, name: string, state: 'pending' | 'rejected') => ({
  kind: 'food.log', client_id: id, user_id: 7, server_url: URL, queued_at: '2026-12-07T10:00:00Z', attempts: 1, state,
  payload: { name, meal: 'lunch', calories: 200, protein: 1, carbs: 2, fat: 3, servings: 2, logged_on: '2026-12-07', logged_at: '2026-12-07T10:00:00Z', client_id: id },
}) as unknown as FoodOutboxEntry

beforeEach(async () => {
  await i18n.changeLanguage('en')
  await mockAsyncStorage.clear()
  useAuthStore.setState({ user: { id: 7 } as never, isAuthenticated: true })
  useServerStore.setState({ serverUrl: URL })
  useLogOutbox.setState({ entries: [], isHydrated: true })
  await useLogOutbox.getState().enqueue(waiting('w', 'Soup', 'pending'))
  await useLogOutbox.getState().enqueue(waiting('r', 'Refused', 'rejected'))
})
afterEach(() => { jest.restoreAllMocks() })

it('copies the day before, entries still waiting to be sent included, with their exact amounts', async () => {
  const list = jest.spyOn(client.foodAPI, 'list').mockResolvedValue([oats])
  const sent: any[] = []
  jest.spyOn(client.foodAPI, 'log').mockImplementation(async (d: any) => { sent.push(d); return { ...d, id: sent.length } })
  const onCopied = jest.fn()
  const view = await render(<CopyDaySheet open day="2026-12-08" onClose={() => {}} onCopied={onCopied} />)
  await waitFor(() => expect(screen.getByText('Oats, Soup')).toBeTruthy())
  expect(list).toHaveBeenCalledWith('2026-12-07')

  await fireEvent.press(screen.getByText('Copy 2 items'))
  await waitFor(() => expect(onCopied).toHaveBeenCalledWith(2, false))
  const copies = sent.filter((d) => d.logged_on === '2026-12-08')
  expect(copies).toHaveLength(2)
  expect(copies[0]).toMatchObject({ name: 'Oats', brand: 'B', meal: 'breakfast', calories: 126.67, protein: 4.33, carbs: 22.25, fat: 2.31, fiber: 3.37, servings: 1 / 3 })
  expect(copies[1]).toMatchObject({ name: 'Soup', meal: 'lunch', calories: 200, servings: 2 })
  expect(copies[0].client_id).not.toBe(copies[1].client_id)
  await view.unmount()
})

it('keeps the copies on the phone when nothing answers', async () => {
  jest.spyOn(client.foodAPI, 'list').mockResolvedValue([oats])
  jest.spyOn(client.foodAPI, 'log').mockRejectedValue(new Error('Network Error'))
  const onCopied = jest.fn()
  const view = await render(<CopyDaySheet open day="2026-12-08" onClose={() => {}} onCopied={onCopied} />)
  await waitFor(() => expect(screen.getByText('Copy 2 items')).toBeTruthy())
  await fireEvent.press(screen.getByText('Copy 2 items'))
  await waitFor(() => expect(onCopied).toHaveBeenCalledWith(2, true))
  expect(useLogOutbox.getState().entries.filter((e) => e.payload.logged_on === '2026-12-08')).toHaveLength(2)
  await view.unmount()
})

it('copies nothing from a day it could not read', async () => {
  jest.spyOn(client.foodAPI, 'list').mockRejectedValue(new Error('Network Error'))
  const view = await render(<CopyDaySheet open day="2026-12-08" onClose={() => {}} onCopied={() => {}} />)
  await waitFor(() => expect(screen.getByText("Couldn't load this day")).toBeTruthy())
  expect(screen.queryByText(/^Copy \d/)).toBeNull()
  await view.unmount()
})
