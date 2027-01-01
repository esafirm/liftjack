import { View } from 'react-native'
import { formatNumber, useTranslation } from '@liftjack/shared'
import { AppText } from '../ui'

interface Props {
  calories: number
  protein: number
  carbs: number
  fat: number
}

// "520 kcal  P 38g  C 62g  F 12g" on one line . Wraps by whole items when the row is too narrow (a 320 phone), never mid-item.
export function MacroSummary({ calories, protein, carbs, fat }: Props) {
  const { t } = useTranslation()
  const num = (v: number) => formatNumber(v, { decimals: 0 })
  const macros = [
    [t('food.macro.proteinInitial'), protein, 'food.macro.proteinSpoken'],
    [t('food.macro.carbsInitial'), carbs, 'food.macro.carbsSpoken'],
    [t('food.macro.fatInitial'), fat, 'food.macro.fatSpoken'],
  ] as const
  return (
    <View className="mt-0.5 flex-row flex-wrap items-center gap-x-2.5 gap-y-1">
      <AppText variant="caption" color="primary" style={{ fontVariant: ['tabular-nums'] }}>
        {t('food.macro.kcal', { n: num(Math.round(calories)) })}
      </AppText>
      <View className="flex-row items-center gap-2">
        {macros.map(([initial, value, spoken]) => (
          // The visible "P 38g" is a letter; the screen reader gets the word and the unit.
          <View key={initial} accessible accessibilityLabel={t(spoken, { n: num(value) })} className="flex-row items-center">
            <AppText variant="caption" color="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {t('food.macro.compact', { n: num(value), initial })}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  )
}
