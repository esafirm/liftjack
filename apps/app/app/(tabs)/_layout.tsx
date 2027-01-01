import { Platform } from 'react-native'
import { Tabs } from 'expo-router'
import { useTranslation } from '@liftjack/shared'
import { useBreakpoint } from '../../src/lib/useBreakpoint'
import { Sidebar } from '../../src/components/shell/Sidebar'
import { TabBar } from '../../src/components/shell/TabBar'
import { tabPressListener, tabRouterOverride } from '../../src/lib/tabStacks'

export default function TabsLayout() {
  const { t } = useTranslation()
  const { lg } = useBreakpoint()
  // Web at lg and up gets a sidebar; phones, tablets below lg and native keep the bottom tabs.
  // Both decide for themselves which of these routes they name.
  const sidebar = Platform.OS === 'web' && lg
  return (
    <Tabs
      // Cross-tab links, tab switches and re-taps: the rule lives in lib/tabStacks.
      UNSTABLE_router={tabRouterOverride}
      screenListeners={tabPressListener}
      // A tab switch is a browser history entry on the web, as a link click is on any site, so
      // Back and Forward walk between tabs. The default only pushes the first switch away from
      // Today and replaces after that. Native keeps the default (Android's back button).
      backBehavior={Platform.OS === 'web' ? 'fullHistory' : undefined}
      tabBar={(props) => (sidebar ? <Sidebar {...props} /> : <TabBar {...props} />)}
      screenOptions={{ headerShown: false, ...(sidebar ? { tabBarPosition: 'left' as const } : null) }}
    >
      <Tabs.Screen name="index" options={{ title: t('nav.today') }} />
      <Tabs.Screen name="workouts" options={{ title: t('nav.workouts') }} />
      <Tabs.Screen name="programs" options={{ title: t('nav.programs') }} />
      <Tabs.Screen name="nutrition" options={{ title: t('nav.food') }} />
      <Tabs.Screen name="progress" options={{ title: t('nav.progress') }} />
      <Tabs.Screen name="weight" options={{ title: t('nav.weight') }} />
      <Tabs.Screen name="settings" options={{ title: t('nav.settings') }} />
    </Tabs>
  )
}
