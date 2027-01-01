import { Platform, Text } from 'react-native'
import { router, Slot } from 'expo-router'
import { act, renderRouter, screen } from 'expo-router/testing-library'
import TabsLayout from '../../app/(tabs)/_layout'
import { useSettingsStore } from '../lib/liftjack'

// The sidebar is web-only. A native tablet is as wide as a desktop window, so this renders the
// real (tabs) layout on iOS with the lg breakpoint met and checks the bottom tab bar is still
// what draws: its three tabs, and none of the sidebar (wordmark, skip link, user menu).
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('../theme/useTheme', () => ({
  useTheme: () => ({
    colors: { raised: '#fff', border: '#ddd', txMuted: '#999', txPrimary: '#000', txSecondary: '#555' },
    brand: { cyan: '#0bc' },
    accent: '#0bc',
  }),
}))
jest.mock('../lib/useBreakpoint', () => ({
  useBreakpoint: () => ({ width: 1280, current: 'xl', sm: true, md: true, lg: true, xl: true }),
}))

const routes = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': () => <Text>HOME</Text>,
  '(tabs)/workouts/index': () => <Text>WORKOUTS</Text>,
  '(tabs)/programs/index': () => <Text>PROGRAMS</Text>,
  '(tabs)/nutrition/_layout': () => <Slot />,
  '(tabs)/nutrition/index': () => <Text>NUTRITION</Text>,
  '(tabs)/progress': () => <Text>PROGRESS</Text>,
  '(tabs)/weight/_layout': () => <Slot />,
  '(tabs)/weight/index': () => <Text>WEIGHT</Text>,
  '(tabs)/settings/index': () => <Text>SETTINGS</Text>,
}

it('keeps the bottom tabs on native at a desktop width', async () => {
  expect(Platform.OS).toBe('ios')
  await renderRouter(routes, { initialUrl: '/' })

  expect(screen.getByText('HOME')).toBeTruthy()
  for (const name of ['Today', 'Food', 'Progress']) expect(screen.getByRole('tab', { name })).toBeTruthy()
  // The rest is reached from Today.
  expect(screen.queryByText('Programs')).toBeNull()
  expect(screen.queryByText('Liftjack')).toBeNull()
  expect(screen.queryByText('Skip to content')).toBeNull()
  expect(screen.queryByLabelText(/user menu/)).toBeNull()
})

it('takes a turned off section out of the bar, and still opens its page', async () => {
  useSettingsStore.setState((s) => ({ settings: { ...s.settings, hide_food: true } }))
  await renderRouter(routes, { initialUrl: '/' })
  expect(screen.queryByRole('tab', { name: 'Food' })).toBeNull()
  expect(screen.getByRole('tab', { name: 'Progress' })).toBeTruthy()

  await act(async () => { router.navigate('/nutrition') })
  expect(screen.getByText('NUTRITION')).toBeTruthy()
  // A page that belongs to a tab keeps that tab lit.
  await act(async () => { router.navigate('/weight') })
  expect(screen.getByRole('tab', { name: 'Progress', selected: true })).toBeTruthy()
})
