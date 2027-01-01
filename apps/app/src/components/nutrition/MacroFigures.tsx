import { View } from 'react-native'
import { formatNumber, useTranslation } from '@liftjack/shared'
import { StatTile } from '../ui'

type Macro = 'protein' | 'carbs' | 'fat' | 'fiber'

interface Props {
  /** Grams of each, in the order they are shown. Null while it isn't known. */
  values: Partial<Record<Macro, number | null | undefined>>
  /** A day's targets: each figure gets the line that fills towards it. */
  targets?: Partial<Record<Macro, number>>
}

// Protein, carbs and fat as figures, with how far each is to its target under it.
export function MacroFigures({ values, targets }: Props) {
  const { t } = useTranslation()
  const whole = (n: number) => formatNumber(Math.round(n), { decimals: 0 })
  return (
    <View className="flex-row gap-4">
      {(Object.keys(values) as Macro[]).map((key) => {
        const value = values[key]
        const target = targets?.[key] ?? 0
        return (
          <View key={key} className="min-w-0 flex-1 gap-2">
            <StatTile
              value={value == null ? '—' : whole(value)}
              unit={value == null ? undefined : target > 0 ? `/ ${whole(target)} g` : 'g'}
              label={t(`food.macro.${key}`)}
            />
            {targets ? (
              <View className="h-1 overflow-hidden rounded-full bg-surface-muted">
                {/* An inline height: on native a percentage height grows past the track. */}
                <View className="bg-accent" style={{ height: 4, width: `${target > 0 ? Math.min(100, ((value ?? 0) / target) * 100) : 0}%` }} />
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
