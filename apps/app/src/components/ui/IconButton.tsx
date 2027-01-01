import type { Ref } from 'react'
import { Pressable, View, type PressableInstance } from 'react-native'
import type { LucideIcon } from './icons'
import { useTheme } from '../../theme/useTheme'
import { Icon, type IconSize } from './Icon'
import { PRESS, touchTarget } from './interaction'

// `back` is a ghost whose glyph, not its box, sits on the page's margin.
type IconButtonVariant = 'brand' | 'danger' | 'ghost' | 'secondary' | 'solid' | 'back'

interface Props {
  icon: LucideIcon
  /** Accessibility label — required, the button has no visible text. */
  label: string
  onPress?: () => void
  variant?: IconButtonVariant
  size?: IconSize
  disabled?: boolean
  className?: string
  /** For a caller that has to put focus back on the button after re-rendering it. */
  ref?: Ref<PressableInstance>
}

const BOX: Record<IconSize, { px: number; cls: string }> = {
  sm: { px: 32, cls: 'w-8 h-8 rounded-xl' },
  md: { px: 40, cls: 'w-10 h-10 rounded-xl' },
  lg: { px: 48, cls: 'w-12 h-12 rounded-xl' },
}

const VARIANT: Record<IconButtonVariant, { bg: string; hover: string }> = {
  brand: { bg: 'bg-surface-muted', hover: 'group-hover/hit:bg-surface-border' },
  danger: { bg: '', hover: 'group-hover/hit:bg-error-500/10' },
  ghost: { bg: '', hover: 'group-hover/hit:bg-surface-muted' },
  secondary: { bg: 'bg-surface-muted', hover: 'group-hover/hit:bg-surface-border' },
  solid: { bg: 'bg-primary', hover: 'group-hover/hit:bg-primary-hover' },
  back: { bg: '', hover: 'group-hover/hit:bg-surface-muted' },
}

// A button that is only a glyph. Deleting is grey like the rest: the question it asks is what warns.
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'ghost',
  size = 'sm',
  disabled = false,
  className = '',
  ref,
}: Props) {
  const { colors, accent } = useTheme()
  const iconColor: Record<IconButtonVariant, string> = {
    brand: accent,
    danger: colors.txMuted,
    ghost: colors.txMuted,
    secondary: colors.txPrimary,
    solid: colors.txInverse,
    back: colors.txPrimary,
  }
  const box = BOX[size]
  const hit = touchTarget(box.px, box.px, { disabled })
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      // The arrow itself, not its box, sits on the page's margin.
      style={variant === 'back' ? [hit.style, { marginLeft: -15 }] : hit.style}
      className={`items-center justify-center ${PRESS.control} ${disabled ? 'opacity-40' : ''} ${hit.outer} ${variant === 'back' ? 'self-start' : ''} ${className}`}
    >
      <View className={`items-center justify-center ${box.cls} ${VARIANT[variant].bg} ${disabled ? '' : VARIANT[variant].hover} ${hit.inner}`}>
        <Icon icon={icon} size={size} color={iconColor[variant]} />
      </View>
    </Pressable>
  )
}
