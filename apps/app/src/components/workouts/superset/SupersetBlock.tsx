import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { AppText } from '../../ui'
import { useGroupColors } from './colors'

export interface SupersetBlockProps {
  /** From groupOf: "A", "B", ... */
  letter: string
  /** From groupColorIndex: picks the colour. */
  colorIndex: number
  /** Number of members. */
  count: number
  /** 0-based round in progress, as currentRound returns it (== total when all are done). */
  round: number
  /** From totalRounds. */
  total: number
  /** A session in progress. Off (templates, history, editors) shows "3 rounds" rather than a
   *  current-round marker that would imply progress the page doesn't have. */
  live?: boolean
  /** The members' content, with SupersetConnector between them. */
  children: ReactNode
  /** Usually a SupersetRestFooter. */
  footer?: ReactNode
  testID?: string
}

// The members of a superset, held together by a bar down their left side, under the group's letter
// and its rounds. One labelled unit for screen readers; its members stay reachable inside it.
export function SupersetBlock({ letter, colorIndex, count, round, total, live = false, children, footer, testID }: SupersetBlockProps) {
  const { t } = useTranslation()
  const c = useGroupColors(colorIndex)
  const shown = Math.max(1, Math.min(round + 1, total))
  return (
    <View
      testID={testID}
      role="group"
      accessibilityLabel={live ? t('workouts.superset.groupLabel', { letter, count, n: shown, total }) : t('workouts.superset.groupLabelStatic', { letter, count, rounds: t('workouts.superset.roundsCount', { count: total }) })}
      style={{ borderLeftWidth: 2, borderColor: c.border }}
    >
      <View className="flex-row items-baseline gap-3 px-4 pt-1">
        <View className="min-w-0 flex-1">
          <AppText variant="heading" numberOfLines={1}>{t('workouts.superset.label', { letter })}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={2}>{t('workouts.superset.subtitle')}</AppText>
        </View>
        {total > 0 ? (
          <AppText color="muted">{live ? t('workouts.superset.round', { n: shown, total }) : t('workouts.superset.roundsCount', { count: total })}</AppText>
        ) : null}
      </View>
      {children}
      {footer}
    </View>
  )
}
