import { fireEvent, render, screen } from '@testing-library/react-native'
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { Button } from './Button'
import { i18n } from '@liftjack/shared'
import { ErrorState } from './ErrorState'

// Same preamble as the other component tests: expo-router can't load under bare jest, and
// the ui barrel reaches it via useTheme → lib/liftjack.
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
}))
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

describe('ErrorState', () => {
  it('reads its retry label from the catalog in Spanish', async () => {
    await i18n.changeLanguage('es')
    const view = await render(<ErrorState title="x" message="y" onRetry={() => {}} />)
    try {
      expect(screen.getByText('Intentar de nuevo')).toBeTruthy()
      expect(screen.queryByText('Try again')).toBeNull()
    } finally {
      // Unmount first: restoring English under a mounted tree is a state update outside act.
      await view.unmount()
      await i18n.changeLanguage('en')
    }
  })

  it('names what failed and why', async () => {
    await render(<ErrorState title="Couldn't load your dashboard" message="Liftjack didn't answer in time." />)
    expect(screen.getByText("Couldn't load your dashboard")).toBeTruthy()
    expect(screen.getByText("Liftjack didn't answer in time.")).toBeTruthy()
  })

  // Asserted on the root props rather than via getByRole: the role is not queryable
  // because the container is deliberately NOT `accessible` — making it so would collapse
  // the title, message and retry into a single unreachable announcement. On Android the
  // live region is what actually announces this, and it is the part that would regress
  // silently if someone deleted it.
  it('announces itself without swallowing the controls inside it', async () => {
    const tree: any = (await render(<ErrorState title="Couldn't load" message="No answer." onRetry={() => {}} />)).toJSON()
    expect(tree.props.accessibilityRole).toBe('alert')
    expect(tree.props.accessibilityLiveRegion).toBe('polite')
    expect(tree.props.accessible).toBeUndefined()
    // and the retry is still reachable as its own node
    expect(screen.getByText('Try again')).toBeTruthy()
  })

  it('offers a retry that actually calls back', async () => {
    const onRetry = jest.fn()
    await render(<ErrorState title="Couldn't load" message="No answer." onRetry={onRetry} />)
    await fireEvent.press(screen.getByText('Try again'))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows no retry when there is nothing to retry', async () => {
    await render(<ErrorState title="Couldn't load" message="No answer." />)
    expect(screen.queryByText('Try again')).toBeNull()
  })

  it('takes one escape hatch alongside the retry', async () => {
    await render(
      <ErrorState title="Couldn't load" message="No answer." onRetry={() => {}}
        secondary={<Button title="Back to workouts" variant="secondary" onPress={() => {}} />} />,
    )
    expect(screen.getByText('Try again')).toBeTruthy()
    expect(screen.getByText('Back to workouts')).toBeTruthy()
  })
})
