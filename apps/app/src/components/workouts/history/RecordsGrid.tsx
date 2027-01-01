import { View } from 'react-native'
import { formatDayInYear, formatNumber, useTranslation, weightShort, displayWeight, workoutDay, type ExerciseSummary } from '@liftjack/shared'
import { AppText, Card } from '../../ui'
import { repsText, weightText } from './format'

interface Cell {
  key: string
  head: string
  /** Null: nothing yet. */
  value: string | null
  date: string
  isNew: boolean
}

type Dated = { started_at: string; tz_offset_minutes?: number }
const dayOf = (d: Dated | null | undefined) => (d ? formatDayInYear(workoutDay(d)) : '')

function useCells(summary: ExerciseSummary, unit: string): Cell[] {
  const { t } = useTranslation()
  if (summary.bodyweight) {
    const b = summary.bodyweight_records
    return [
      { key: 'best', head: t('exercises.history.records.bestSet'), best: b?.best_reps, fmt: repsText },
      { key: 'total', head: t('exercises.history.records.mostTotal'), best: b?.best_total_reps, fmt: repsText },
      {
        key: 'added',
        head: t('exercises.history.records.heaviestAdded'),
        best: b?.max_added,
        fmt: (lbs: number) => t('exercises.history.units.addedWeight', { value: formatNumber(displayWeight(lbs, unit)), unit: weightShort(unit) }),
      },
    ].map(({ key, head, best, fmt }) => ({
      key,
      head,
      value: best ? fmt(best.value) : null,
      date: dayOf(best),
      isNew: !!best?.is_new,
    }))
  }
  return (summary.records ?? []).map((r) => ({
    key: `r${r.reps}`,
    head: t('exercises.history.records.reps', { count: r.reps, amount: formatNumber(r.reps, { decimals: 0 }) }),
    value: r.weight != null ? weightText(r.weight, unit) : null,
    date: r.weight != null && r.started_at ? dayOf({ started_at: r.started_at, tz_offset_minutes: r.tz_offset_minutes }) : '',
    isNew: r.is_new && r.weight != null,
  }))
}

// Heaviest weight for 1, 3, 5, 8, 10 and 12 reps (or the bodyweight bests), three to a row. A
// record from the latest workout says "New" in place of its date.
export function RecordsGrid({ summary, unit }: { summary: ExerciseSummary; unit: string }) {
  const { t } = useTranslation()
  const cells = useCells(summary, unit)
  const rows: Cell[][] = []
  for (let i = 0; i < cells.length; i += 3) rows.push(cells.slice(i, i + 3))
  return (
    <Card className="gap-4">
      <View>
          <AppText variant="heading">{t('exercises.history.records.title')}</AppText>
        <AppText variant="caption" color="muted">
          {t(summary.bodyweight ? 'exercises.history.records.helpBw' : 'exercises.history.records.help')}
        </AppText>
      </View>
      <View className="gap-5">
        {rows.map((row) => (
          <View key={row[0].key} className="flex-row gap-4">
            {row.map((c) => (
              <View
                key={c.key}
                accessible
                accessibilityLabel={`${c.head}: ${c.value ?? t('exercises.history.records.notYet')}${c.date ? `, ${c.date}` : ''}${c.isNew ? `, ${t('exercises.history.records.newBadge')}` : ''}`}
                className="min-w-0 flex-1"
              >
                <AppText variant="caption" color="muted" numberOfLines={2}>{c.head}</AppText>
                <AppText
                  variant="subheading"
                  color={c.value == null ? 'muted' : 'primary'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {c.value ?? t('exercises.history.records.notYet')}
                </AppText>
                <AppText variant="caption" color={c.isNew ? 'primary' : 'muted'} numberOfLines={1}>{c.isNew ? t('exercises.history.records.newBadge') : c.date}</AppText>
              </View>
            ))}
          </View>
        ))}
      </View>
    </Card>
  )
}
