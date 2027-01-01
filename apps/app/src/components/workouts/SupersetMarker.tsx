import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { AppText } from '../ui'

interface MarkerProps {
  /** From groupOf: "A", "B", ... */
  letter: string
  /** 1-based place of this exercise inside its group. */
  position: number
  total: number
}

// "A1" on a list row, read out in full.
export function SupersetMarker({ letter, position, total }: MarkerProps) {
  const { t } = useTranslation()
  return (
    <View
      accessible
      accessibilityLabel={t('workouts.superset.position', { letter, position, total })}
      className="flex-row items-center self-start rounded-md bg-surface-muted px-1.5 py-0.5"
    >
      <AppText variant="label" className="text-xs">
        {`${letter}${position}`}
      </AppText>
    </View>
  )
}
