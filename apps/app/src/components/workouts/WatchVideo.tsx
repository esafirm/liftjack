import { Linking } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { tutorialOf } from '../../lib/tutorials'
import { Button } from '../ui/Button'
import { Play } from '../ui/icons'
import type { ClipProps } from './ExerciseFigure'

/** Opens the YouTube video of an exercise that has no clip. Nothing for one that has neither. */
export function WatchVideo({ exercise }: Pick<ClipProps, 'exercise'>) {
  const { t } = useTranslation()
  const video = tutorialOf(exercise.slug)
  if (!video) return null
  return <Button size="sm" variant="secondary" icon={Play} title={t('clip.watch')} onPress={() => { Linking.openURL(video.url).catch(() => {}) }} />
}
