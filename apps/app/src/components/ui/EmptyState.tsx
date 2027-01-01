import { ReactNode } from 'react'
import { View } from 'react-native'
import { AppText } from './Typography'

interface Props {
  title: string
  subtitle?: string
  action?: ReactNode
  compact?: boolean
}

// What a list says when it has nothing to show, and the way on from there.
export function EmptyState({ title, subtitle, action, compact = false }: Props) {
  return (
    <View className={compact ? 'py-6' : 'py-10'}>
      <AppText variant={compact ? 'heading' : 'title'} headingLevel={2}>{title}</AppText>
      {subtitle ? <AppText color="muted" className="mt-1">{subtitle}</AppText> : null}
      {action ? <View className="mt-5 items-start">{action}</View> : null}
    </View>
  )
}
