import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { useMotion } from '../../lib/useMotion'
import { part } from '../../lib/pageTransition'
import { clipOf, isDrawn } from '../../lib/clips'
import { Pause, Play } from '../ui/icons'
import { ExerciseFigure, PictureButton, type ClipProps } from './ExerciseFigure'

const FILL = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } as const
// A drawing stands on black, so it is shown whole and the black goes on around it.
const WHOLE = { ...FILL, objectFit: 'contain' } as const
const BUTTON = {
  position: 'absolute', right: 8, bottom: 8, width: 44, height: 44, borderRadius: 22, border: 0, padding: 0, cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)',
} as const

// A few silent seconds of one rep, looping. It can always be paused (WCAG 2.2.2), and with reduced
// motion it waits to be asked. An exercise of one's own, or a clip that fails to load, shows the
// muscles it works.
export function ExerciseClip(props: ClipProps) {
  const { t } = useTranslation()
  const { reduced } = useMotion()
  const src = clipOf(props.exercise.slug)
  const drawn = isDrawn(props.exercise.slug)
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState<string>()
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    // Autoplay can be refused (low power mode): the button then says Play, which is the truth.
    if (!reduced) video.current?.play().catch(() => {})
    else video.current?.pause()
  }, [src, reduced])
  if (!src || failed === src) return <ExerciseFigure {...props} />
  const toggle = () => (video.current?.paused ? video.current.play().catch(() => {}) : video.current?.pause())
  return (
    <View {...part('figure')} className="w-full overflow-hidden" style={{ height: props.height, backgroundColor: drawn ? '#000000' : '#111111' }}>
      <video
        ref={video}
        src={src}
        poster={src.replace('.mp4', '.jpg')}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={t('clip.label', { name: props.exercise.name })}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(src)}
        style={drawn ? WHOLE : FILL}
      />
      <PictureButton onPress={props.onPress} pressLabel={props.pressLabel} />
      <button type="button" aria-label={t(playing ? 'clip.pause' : 'clip.play')} onClick={toggle} style={BUTTON}>
        {playing ? <Pause size={18} color="#ffffff" /> : <Play size={18} color="#ffffff" />}
      </button>
    </View>
  )
}
