import { ReactNode } from 'react'
import { View } from 'react-native'
import { AppText } from './Typography'

interface Props {
  title?: string
  /** Muted helper text under the rows, for explaining a whole group. */
  footnote?: string
  children: ReactNode
  className?: string
}

// A titled group of settings rows.
export function SettingsGroup({ title, footnote, children, className = '' }: Props) {
  return (
    <View className={className}>
      {title ? <AppText variant="heading" className="mb-1">{title}</AppText> : null}
      {children}
      {footnote ? (
        <AppText variant="caption" color="muted" className="mt-2">
          {footnote}
        </AppText>
      ) : null}
    </View>
  )
}
