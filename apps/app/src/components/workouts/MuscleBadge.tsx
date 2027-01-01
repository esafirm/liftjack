import { useTranslation } from '@liftjack/shared'
import { AppText } from '../ui'
import { muscleLabel } from '../../utils/exerciseUtils'

// The muscle an exercise works, as the small grey words beside its name.
export function MuscleBadge({ muscle }: { muscle: string }) {
  // Re-renders on a language switch: the badge names the muscle from the catalog.
  useTranslation()
  return <AppText variant="caption" color="muted" className="capitalize">{muscleLabel(muscle)}</AppText>
}
