import type { BottomTabBarProps } from 'expo-router/js-tabs'

// What the default bar does on a press: the event lets a screen intercept it (and makes a
// focused tab's stack pop to its root), and only an unprevented press on another tab switches.
export function pressTab({ emitter, navigateToTab }: Pick<BottomTabBarProps, 'emitter' | 'navigateToTab'>, key: string, focused: boolean) {
  const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true })
  if (!focused && !event.defaultPrevented) navigateToTab(key)
}

// RN's types have neither prop; react-native-web renders an <a href> with aria-current.
export const navLinkProps = (href: string, current: boolean) => ({ href, 'aria-current': current ? 'page' : undefined }) as object
