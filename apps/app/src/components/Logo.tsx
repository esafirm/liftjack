import Svg, { Path, Rect } from 'react-native-svg'
import { BARBELL, type BarbellInk, type BarbellMarkData } from '@liftjack/shared'

// Draws a barbell mark of brand/barbell.ts. The colours stay per call: the sign-in page and the
// failure mark use their own.
export function BarbellMark({
  size = 34,
  mark = BARBELL,
  bar = '#ffffff',
  plate = '#ffffff',
  plateEdge = '#9a9a9a',
  highlight = true,
}: {
  size?: number
  mark?: BarbellMarkData
  bar?: string
  plate?: string
  plateEdge?: string
  highlight?: boolean
}) {
  const ink: Record<BarbellInk, string> = { bar, plate, plateEdge, highlight: '#ffffff', collar: '#6b6b6b' }
  const spin = (r?: readonly [number, number, number]) =>
    r ? { transform: `rotate(${r[0]} ${r[1]} ${r[2]})` } : {}

  return (
    <Svg width={size} height={size} viewBox={mark.viewBox}>
      {mark.shapes.map((s, i) => {
        if (s.kind === 'stroke') {
          return (
            <Path
              key={i}
              d={s.d}
              fill="none"
              stroke={ink[s.ink]}
              strokeWidth={s.width}
              strokeLinecap={s.cap ?? 'round'}
              {...spin(s.rotate)}
            />
          )
        }
        // `highlight={false}` drops the specular strips — wanted for the flat all-white
        // watermark, where they would read as a seam rather than as a shine.
        if (s.ink === 'highlight' && !highlight) return null
        return (
          <Rect
            key={i}
            x={s.x}
            y={s.y}
            width={s.w}
            height={s.h}
            rx={s.rx}
            fill={ink[s.ink]}
            opacity={s.opacity}
            {...spin(s.rotate)}
          />
        )
      })}
    </Svg>
  )
}
