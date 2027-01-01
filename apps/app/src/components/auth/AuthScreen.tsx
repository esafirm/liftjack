import { type ReactNode } from 'react'
import { Linking, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from '@liftjack/shared'
import { useBreakpoint } from '../../lib/useBreakpoint'
import { PRIVACY_URL } from '../../lib/siteLinks'
import { AppText } from '../ui/Typography'
import { Barbell, type BarbellMotion } from '../ui/Barbell'
import { interactive } from '../ui/interaction'
import { linkProps } from '../ui/link'

/** What someone who is not signed in sees: the bar, a line about it, and the one thing to do. */
export function AuthScreen({ bar, title, subtitle, children }: { bar: BarbellMotion; title: string; subtitle: string; children?: ReactNode }) {
  const { t } = useTranslation()
  const { lg } = useBreakpoint()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      className="flex-1 bg-surface-base"
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View role={Platform.OS === 'web' ? 'main' : undefined} className="mx-auto w-full max-w-[1040px] flex-1 px-6 pb-4 pt-6 lg:px-12 lg:py-12">
        <AppText variant="heading" headingLevel={2}>Liftjack</AppText>
        <View className="min-h-[200px] flex-1 justify-center">
          <Barbell motion={bar} scale={lg ? 2.2 : 1.35} />
        </View>
        <View className="w-full max-w-[440px]">
          <AppText variant="display" headingLevel={1}>{title}</AppText>
          <AppText className="mt-3 text-[17px] leading-6" color="secondary">{subtitle}</AppText>
          <View className="mt-8 gap-4">{children}</View>
          <Pressable
            {...linkProps(PRIVACY_URL, () => { Linking.openURL(PRIVACY_URL).catch(() => {}) })}
            className={`mt-2 min-h-11 justify-center self-start active:opacity-60 ${interactive('hover:opacity-80')}`}
          >
            <AppText variant="label" color="muted">{t('auth.privacyLink')}</AppText>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  )
}
