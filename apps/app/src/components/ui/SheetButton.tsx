import { Pressable } from 'react-native'
import * as Haptics from 'expo-haptics'
import type { LucideIcon } from './icons'
import { semanticInk } from '../../theme/theme'
import { useTheme } from '../../theme/useTheme'
import { AppText } from './Typography'

type Variant = 'muted' | 'neutral' | 'primary' | 'destructive' | 'destructiveQuiet'

interface Props {
  label: string
  onPress: () => void
  variant?: Variant
  /** Optional leading icon (e.g. the action's glyph). */
  icon?: LucideIcon
  /** Content alignment — 'left' for menu-row actions, 'center' for Cancel/confirm. */
  align?: 'center' | 'left'
  disabled?: boolean
}

// The button inside sheets: Cancel and confirm, and each option of an ActionSheet.
//  • muted, neutral: grey, in secondary or primary words
//  • primary: the white button
//  • destructive: red words on grey; destructiveQuiet has no fill, as one of a sheet's options
const FILL: Record<Variant, string> = {
  muted: 'bg-surface-muted active:opacity-70',
  neutral: 'bg-surface-muted active:opacity-80',
  primary: 'bg-primary active:opacity-90',
  destructive: 'bg-surface-muted active:opacity-70',
  destructiveQuiet: 'bg-transparent active:opacity-70',
}

export function SheetButton({
  label, onPress, variant = 'muted', icon: Icon, align = 'center', disabled = false,
}: Props) {
  const { colors, isDark } = useTheme()
  const danger = semanticInk[isDark ? 'dark' : 'light'].error
  const color =
    variant === 'muted' ? colors.txSecondary
    : variant === 'neutral' ? colors.txPrimary
    : variant === 'primary' ? colors.txInverse
    : danger

  const press = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    onPress()
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      disabled={disabled}
      className={`h-[52px] w-full flex-row items-center gap-2.5 rounded-xl active:scale-[0.98] ${
        align === 'left' ? 'justify-start px-4' : 'justify-center'
      } ${FILL[variant]} ${disabled ? 'opacity-50' : ''}`}
    >
      {Icon ? <Icon size={18} color={color} /> : null}
      <AppText variant="bodySemibold" style={{ color }}>{label}</AppText>
    </Pressable>
  )
}
