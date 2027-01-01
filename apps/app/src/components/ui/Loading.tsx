import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { AppText } from './Typography'
import { Barbell } from './Barbell'

/** The whole screen waits: a bar going up and down. */
export function Loading() {
  const { t } = useTranslation()
  return (
    <View className="flex-1 items-center justify-center gap-10 bg-surface-base" accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
      <View className="w-56"><Barbell motion="rep" scale={0.7} /></View>
      <AppText variant="body" color="muted">{t('common.loading')}</AppText>
    </View>
  )
}
