import { Pressable, View } from 'react-native'
import { SlidersHorizontal } from './icons'
import { useTranslation } from '@liftjack/shared'
import { useTheme } from '../../theme/useTheme'
import { AppText } from './Typography'

interface Props {
  /** How many filters are on. Zero is the plain button; more lights it up with the count. */
  active: number
  onPress: () => void
}

// Opens the filters of the list whose search field it sits beside, with how many are on.
export function FilterButton({ active, onPress }: Props) {
  const { t } = useTranslation()
  const { accent, colors } = useTheme()
  const on = active > 0
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? t('filters.buttonActive', { active }) : t('filters.button')}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-xl bg-surface-muted active:scale-95"
    >
      <SlidersHorizontal size={16} color={on ? accent : colors.txSecondary} strokeWidth={2.2} />
      {on ? (
        <View className="absolute -right-1.5 -top-1.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1">
          <AppText variant="caption" className="text-[11px] font-semibold" style={{ color: colors.txInverse }}>
            {active}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  )
}
