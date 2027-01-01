import { Text } from 'react-native'
import { renderRouter, screen } from 'expo-router/testing-library'
import NotFound from '../../app/+not-found'
import { useAuthStore } from './liftjack'

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

function target(label: string) {
  const Screen = () => <Text>{label}</Text>
  return Screen
}

describe('+not-found', () => {
  const routes = { index: target('HOME'), login: target('LOGIN'), '+not-found': NotFound }
  it.each([[true, 'HOME'], [false, 'LOGIN']])('signed in = %s goes to %s', async (authed, label) => {
    useAuthStore.setState({ isAuthenticated: authed })
    await renderRouter(routes, { initialUrl: '/no/such/page' })
    expect(screen.getByText(label)).toBeTruthy()
  })
})
