import { Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { useTranslation } from '@liftjack/shared'
import { AppText, interactive, isPlainClick, type Click } from '../ui'
import { part } from '../../lib/pageTransition'
import { useSections } from '../../lib/sections'
import { navLinkProps, pressTab } from './pressTab'

const web = Platform.OS === 'web'

// The bar names three places. Every other tab route belongs to one of them, which stays lit while
// that route is open.
const TABS = [
  { name: 'index', href: '/', label: 'nav.today', holds: ['index', 'workouts', 'programs', 'settings'] },
  { name: 'nutrition', href: '/nutrition', label: 'nav.food', holds: ['nutrition'] },
  { name: 'progress', href: '/progress', label: 'nav.progress', holds: ['progress', 'weight'] },
] as const

/** The bottom bar of a phone: words only. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation()
  const sections = useSections()
  const insets = useSafeAreaInsets()
  const current = state.routes[state.index].name
  return (
    <View
      role="navigation"
      {...part('bar')}
      aria-label={t('nav.primary')}
      className="flex-row bg-surface-base px-4"
      style={{ paddingBottom: insets.bottom }}
    >
      {TABS.map((tab) => {
        const route = state.routes.find((r) => r.name === tab.name)
        if (!route || (tab.name === 'nutrition' && !sections.food)) return null
        const lit = (tab.holds as readonly string[]).includes(current)
        return (
          <Pressable
            key={tab.name}
            accessibilityRole={web ? 'link' : 'tab'}
            accessibilityState={web ? undefined : { selected: lit }}
            onPress={(e) => {
              const click = e as unknown as Click
              if (web && !isPlainClick(click)) return
              if (web) click.preventDefault?.()
              pressTab({ emitter, navigateToTab }, route.key, current === tab.name, state.routes.indexOf(route) - state.index)
            }}
            className={`h-14 flex-1 items-center justify-center active:opacity-60 ${interactive('hover:opacity-80')}`}
            {...(web ? navLinkProps(tab.href, lit) : null)}
          >
            <AppText variant={lit ? 'bodySemibold' : 'body'} color={lit ? 'primary' : 'muted'} className="text-base">{t(tab.label)}</AppText>
          </Pressable>
        )
      })}
    </View>
  )
}
