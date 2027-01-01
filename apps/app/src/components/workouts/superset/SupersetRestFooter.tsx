import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { AppText } from '../../ui'
import { Icon } from '../../ui/Icon'
import { Timer } from '../../ui/icons'
import { useTheme } from '../../../theme/useTheme'

export interface SupersetRestFooterProps {
  /** Already formatted, e.g. restLabel(75) or "1:15". */
  rest: string
  /** The member the round ends on (its rest is the one used, as roundRest says). */
  afterName: string
  /** 1-based number of the round that follows. Omit (or null) for the last round. */
  nextRound?: number | null
}

// The duration at the block's foot. The sentence ("Rest 1:15 after Row, then
// round 3") is the label screen readers hear and the web tooltip; sighted users get the icon
// and the number, since the header already says rest comes after each round.
export function SupersetRestFooter({ rest, afterName, nextRound }: SupersetRestFooterProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const label = nextRound
    ? t('workouts.superset.restThen', { rest, name: afterName, n: nextRound })
    : t('workouts.superset.restThenLast', { rest, name: afterName })
  return (
    <View className="flex-row items-center px-4 pb-1">
      <View
        role="img"
        aria-label={label}
        accessibilityLabel={label}
        // @ts-expect-error title is a react-native-web prop (tooltip); native ignores it
        title={label}
        className="flex-row items-center gap-1.5 "
      >
        <Icon icon={Timer} size={15} color={colors.txMuted} />
        <AppText variant="caption" color="muted">{rest}</AppText>
      </View>
    </View>
  )
}
