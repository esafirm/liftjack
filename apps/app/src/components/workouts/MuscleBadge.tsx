import { View } from 'react-native'
import { useTranslation } from '@lyftr/shared'
import { AppText } from '../ui'
import { muscleLabel } from '../../utils/exerciseUtils'

// The one muscle chip. `border` is the picker badge's outlined variant; `selfStart` stops a column
// parent stretching it.
export function MuscleBadge({ muscle, wide = false, border = false, selfStart = false, pill = false }: {
  muscle: string
  /** The exercise page's tag row: the same pill as its equipment and category tags. */
  pill?: boolean
  wide?: boolean
  border?: boolean
  selfStart?: boolean
}) {
  // Re-renders on a language switch: the badge names the muscle from the catalog.
  useTranslation()
  return (
    <View
      className={`${pill ? 'rounded-full px-3 py-1' : `rounded py-0.5 ${wide ? 'px-2' : 'px-1.5'}`} ${selfStart ? 'self-start' : ''} bg-surface-muted ${
        border || pill ? 'border border-surface-border' : ''
      }`}
    >
      <AppText variant="caption" color="secondary" className="capitalize">
        {muscleLabel(muscle)}
      </AppText>
    </View>
  )
}
