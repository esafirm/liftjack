import { Image, View } from 'react-native'
import { Dumbbell } from '../ui/icons'
import type { LucideIcon } from '../ui/icons'
import { useTheme } from '../../theme/useTheme'
import { useImageRetry } from '../../hooks/useImageRetry'
import { useExercisePhoto } from '../../hooks/useExercisePhoto'
import { MuscleThumb, muscleFigure, type Muscles } from './MuscleThumb'

type Size = 'row' | 'hero'

interface Props {
  url?: string
  /** 'row' is 44px, 'hero' 56px. */
  size?: Size
  /** Shown when there is no picture and no muscles are known. */
  fallbackIcon?: LucideIcon
  /** A custom exercise's own picture. With a photoId it replaces `url`; without one nothing changes. */
  photo?: { exerciseId: number; photoId?: string }
  /** The exercise itself. With no picture to show, the muscles it works are drawn in place of the glyph. */
  muscles?: Muscles
}

const BOX: Record<Size, { box: string; icon: number }> = {
  row: { box: 'w-11 h-11', icon: 20 },
  hero: { box: 'w-14 h-14', icon: 24 },
}

// An exercise's picture. With none, or one that does not load:
// the muscles worked, or a glyph when they aren't known.
export function ExerciseImage({ url, size = 'row', fallbackIcon: Fallback = Dumbbell, photo, muscles }: Props) {
  const { accent } = useTheme()
  const { failed, key, onError } = useImageRetry(url)
  // The 192px thumbnail is plenty for the 44/56px box. Until it arrives, or if it never does,
  // the chip stands in.
  const own = useExercisePhoto(photo?.exerciseId ?? 0, 'thumb', photo?.photoId)

  const s = BOX[size]
  const chip = () => {
    const figure = muscles ? muscleFigure(muscles) : null
    return (
      <View className={`${s.box} items-center justify-center overflow-hidden`}>
        {figure ? <MuscleThumb figure={figure} /> : <Fallback size={s.icon} color={accent} strokeWidth={2} />}
      </View>
    )
  }
  if (photo?.photoId) {
    if (own.uri) {
      return <Image source={{ uri: own.uri }} resizeMode="cover" className={`${s.box} rounded-xl bg-surface-muted`} />
    }
    return chip()
  }
  if (!url || failed) {
    return chip()
  }
  return (
    <Image
      key={key}
      source={{ uri: url }}
      onError={onError}
      resizeMode="cover"
      // Android decodes an image at its full size unless told otherwise: an original (750x500, or
      // more) per 44px row kept hundreds of MB of bitmaps alive over a long scroll. iOS sizes it already.
      resizeMethod="resize"
      className={`${s.box} rounded-xl bg-surface-muted`}
    />
  )
}
