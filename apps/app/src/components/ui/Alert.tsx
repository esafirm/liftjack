import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from './icons'
import { semanticInk } from '../../theme/theme'
import type { SemanticTone } from '@liftjack/shared'
import { useTheme } from '../../theme/useTheme'
import { AppText } from './Typography'

// Something the person should know before going on, in words, with what they can do about it.
const ICONS: Record<SemanticTone, typeof AlertCircle> = {
  error: AlertCircle,
  success: CheckCircle2,
  warning: TriangleAlert,
  info: Info,
}

interface Props {
  variant: SemanticTone
  children: ReactNode
  className?: string
  /** 'compact' for dense surfaces — inside a sheet, where a full-size alert outweighs
   *  the copy it is qualifying and pushes the buttons off a short screen. */
  size?: 'default' | 'compact'
  /** Answers to what it asks ("Already logged today, log again?"); `primary` is the one that commits. */
  actions?: { label: string; onPress: () => void; primary?: boolean }[]
}

export function Alert({ variant, children, className = '', size = 'default', actions }: Props) {
  const { isDark } = useTheme()
  const Icon = ICONS[variant]
  const color = semanticInk[isDark ? 'dark' : 'light'][variant]
  const compact = size === 'compact'

  return (
    <View
      accessibilityRole="alert"
      className={`flex-row items-start rounded-xl bg-surface-muted ${
        compact ? 'gap-2.5 px-3 py-2.5' : 'gap-3 p-3.5'
      } ${className}`}
    >
      <Icon size={compact ? 15 : 18} color={color} strokeWidth={2.2} style={{ marginTop: compact ? 1.5 : 1 }} />
      <View className="min-w-0 flex-1">
        <AppText variant={compact ? 'caption' : 'body'}>
          {children}
        </AppText>
        {actions?.length ? (
          <View className="mt-2 flex-row gap-2">
            {actions.map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                onPress={a.onPress}
                className={`min-h-11 justify-center rounded-xl px-4 active:opacity-80 ${a.primary ? 'bg-primary' : 'bg-surface-border'}`}
              >
                <AppText variant="caption" color={a.primary ? 'inverse' : 'primary'} className="font-sans-semibold">{a.label}</AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )
}
