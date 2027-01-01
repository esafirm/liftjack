import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { changePage } from '../../lib/pageTransition'

// What the default bar does on a press: the event lets a screen intercept it (and makes a
// focused tab's stack pop to its root), and only an unprevented press on another tab switches.
export function pressTab({ emitter, navigateToTab }: Pick<BottomTabBarProps, 'emitter' | 'navigateToTab'>, key: string, focused: boolean, steps = 0) {
  const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true })
  if (!focused && !event.defaultPrevented) changePage(steps === 0 ? 'fade' : steps > 0 ? 'next' : 'previous', () => navigateToTab(key))
}

// RN's types have neither prop; react-native-web renders an <a href> with aria-current.
export const navLinkProps = (href: string, current: boolean) => ({ href, 'aria-current': current ? 'page' : undefined }) as object
