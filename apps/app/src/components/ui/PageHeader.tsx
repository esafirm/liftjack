import { ReactNode } from 'react'
import { View } from 'react-native'
import { part } from '../../lib/pageTransition'
import { ArrowLeft } from './icons'
import { IconButton } from './IconButton'
import { AppText } from './Typography'

export interface PageHeaderProps {
  /** Left off on a page that sets its own H1 further down: the row is then back and action. */
  title?: string
  /** Clamp the title to this many lines; for a title from data (an exercise name), not copy. */
  titleLines?: number
  subtitle?: ReactNode
  action?: ReactNode
  /** The one back pattern; `label` is the accessibility label ("Back to Programs"). */
  back?: { onPress: () => void; label: string }
}

// A page's name, large, with its action beside it. On an inner page the way back has the first
// line to itself, its arrow on the page's margin.
export function PageHeader({ title, titleLines, subtitle, action, back }: PageHeaderProps) {
  const heading = title ? <AppText {...part('title')} variant="page" numberOfLines={titleLines} className="self-start">{title}</AppText> : null
  const note = typeof subtitle === 'string' && subtitle ? <AppText color="muted" className={title ? 'mt-1' : ''}>{subtitle}</AppText> : subtitle || null
  if (!back) {
    return (
      <View className="min-h-11 flex-row items-center gap-3">
        <View className="min-w-0 flex-1">{heading}{note}</View>
        {action ? <View>{action}</View> : null}
      </View>
    )
  }
  return (
    <View>
      <View className="min-h-11 flex-row items-center justify-between gap-3">
        <IconButton icon={ArrowLeft} label={back.label} onPress={back.onPress} variant="back" size="md" />
        {action ? <View>{action}</View> : null}
      </View>
      {heading || note ? <View className="mt-3">{heading}{note}</View> : null}
    </View>
  )
}
