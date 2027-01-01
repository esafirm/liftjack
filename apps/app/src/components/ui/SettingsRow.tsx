import { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { ChevronRight } from './icons'
import { Icon as Glyph } from './Icon'
import { interactive } from './interaction'
import { linkProps } from './link'
import { useTheme } from '../../theme/useTheme'
import { AppText } from './Typography'

interface Props {
  label: string
  /** Muted sub-label under the title (wraps). */
  description?: string
  /** Right-aligned muted current value (e.g. an email or "lbs"). Ignored if `right` is set. */
  value?: string
  /** Right-aligned control node, a Toggle or a small button. Takes precedence over `value`. */
  right?: ReactNode
  /** Full-width control rendered under the row, a SegmentedControl or stepper (avoids the
   *  native right-slot collapse that clips flex-1 controls). */
  below?: ReactNode
  onPress?: () => void
  /** The page a drill-in row opens: a real link on web, the same button on native. */
  href?: string
  /** Drill-in affordance. */
  chevron?: boolean
  /** Red label for delete/reset-style actions. */
  destructive?: boolean
  /** Hairline top border, set on every row but the first to divide a group. */
  divider?: boolean
}

// A label on the left, its value or control on the right (or a full-width control below).
export function SettingsRow({ label, description, value, right, below, onPress, href, chevron, destructive, divider }: Props) {
  const { colors } = useTheme()
  // A row with an href is a link on web; linkProps keeps it the same button on native.
  const press = href && onPress ? linkProps(href, onPress) : { onPress }

  const line = (
    <View className="min-h-14 flex-row items-center py-3">
      <View className="min-w-[40%] flex-1 pr-3">
        <AppText className="text-[17px]" color={destructive ? 'error' : undefined}>{label}</AppText>
        {description ? (
          <AppText variant="caption" color="muted" className="mt-0.5">
            {description}
          </AppText>
        ) : null}
      </View>
      {right ? right : value ? (
        <AppText className="max-w-[56%] shrink text-[17px]" color="muted" numberOfLines={1}>{value}</AppText>
      ) : null}
      {chevron ? <Glyph icon={ChevronRight} size={18} color={colors.txMuted} strokeWidth={2} style={{ marginLeft: 4 }} /> : null}
    </View>
  )

  return (
    <View className={divider ? 'border-t border-surface-border' : ''}>
      {onPress ? (
        <Pressable accessibilityRole="button" {...press} className={`active:opacity-60 ${interactive('hover:opacity-80')}`}>
          {line}
        </Pressable>
      ) : (
        line
      )}
      {below ? <View className="pb-3">{below}</View> : null}
    </View>
  )
}
