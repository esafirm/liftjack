import { render, screen } from '@testing-library/react-native'
import Login from '../../../app/(auth)/login'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
let mockInfo: Record<string, unknown> | null = null
jest.mock('../../lib/liftjack', () => ({ ...jest.requireActual('../../lib/liftjack'), useServerInfo: () => mockInfo }))

describe('signing in (en-US)', () => {
  it('offers Google and nothing else', async () => {
    mockInfo = { registration_open: true }
    await render(<Login />)
    expect(screen.getAllByRole('button').map((b) => b.props.accessibilityLabel)).toEqual(['Continue with Google', undefined])
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy()
    expect(screen.queryByText(/new accounts/)).toBeNull()
  })

  it('says so while new accounts are closed, and still lets the others in', async () => {
    mockInfo = { registration_open: false }
    await render(<Login />)
    expect(screen.getByText(/isn't taking new accounts/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy()
  })
})
