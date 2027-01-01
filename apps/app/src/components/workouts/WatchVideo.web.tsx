import { useId, useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { tutorialOf } from '../../lib/tutorials'
import { AppText } from '../ui/Typography'
import { Button } from '../ui/Button'
import { Play } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { SheetButton } from '../ui/SheetButton'
import type { ClipProps } from './ExerciseFigure'

const FRAME = { width: '100%', height: '100%', border: 0, display: 'block' } as const
const EXTERNAL = { target: 'blank', rel: 'noreferrer' }

/**
 * Opens the YouTube video of an exercise that has no clip. Nothing for one that has neither.
 * YouTube hears of it only then: the player isn't in the page before the sheet is open.
 */
export function WatchVideo({ exercise }: Pick<ClipProps, 'exercise'>) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const video = tutorialOf(exercise.slug)
  if (!video) return null
  const close = () => setOpen(false)
  return (
    <>
      <Button size="sm" variant="secondary" icon={Play} title={t('clip.watch')} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={close} labelledBy={titleId} width="lg">
        <AppText nativeID={titleId} variant="heading" className="px-6 pb-4">{exercise.name}</AppText>
        {/* Muted, so it starts by itself on a phone and leaves the lifter's music alone. The policy is
            the iframe's own: YouTube plays nothing for a page that sends no referrer, as ours don't. */}
        <View className="w-full bg-black" style={{ aspectRatio: 16 / 9 }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=1&playsinline=1&rel=0&loop=1&playlist=${video.id}`}
            title={t('clip.label', { name: exercise.name })}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            style={FRAME}
          />
        </View>
        <View className="px-6 pt-1">
          <AppText variant="caption" color="muted" className="min-h-11 py-3" {...({ href: video.url, hrefAttrs: EXTERNAL } as object)}>
            {t('clip.youtube', { channel: video.channel })}
          </AppText>
          <SheetButton label={t('common.close')} onPress={close} />
        </View>
      </Sheet>
    </>
  )
}
