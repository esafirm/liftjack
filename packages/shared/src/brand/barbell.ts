// The barbell marks as geometry: the coordinates and which palette slot each shape uses. Logo.tsx draws them.

/** Palette slots. A renderer decides what each one actually is, so the same mark can be
 *  all-white on a gradient, cyan on a chip, or muted as an error state. */
export type BarbellInk = 'bar' | 'plate' | 'plateEdge' | 'highlight' | 'collar'

export interface BarbellStroke {
  kind: 'stroke'
  d: string
  ink: BarbellInk
  width: number
  /** 'round' for a loaded bar's ends; 'butt' where the drawing wants a cut edge. */
  cap?: 'round' | 'butt'
  /** [degrees, cx, cy] — applied to this shape alone, so no renderer needs groups. */
  rotate?: readonly [number, number, number]
}

export interface BarbellFill {
  kind: 'fill'
  x: number
  y: number
  w: number
  h: number
  rx: number
  ink: BarbellInk
  opacity?: number
  /** [degrees, cx, cy] — applied to this shape alone, so no renderer needs groups. */
  rotate?: readonly [number, number, number]
}

export type BarbellShape = BarbellStroke | BarbellFill

export interface BarbellMarkData {
  viewBox: string
  shapes: readonly BarbellShape[]
}

/** One end's plate stack. `dy` shifts it onto whichever bar line the mark uses. */
const plates = (
  x: number,
  edgeX: number,
  dy = 0,
  rotate?: readonly [number, number, number],
): BarbellFill[] => [
  { kind: 'fill', x: edgeX, y: 10 + dy, w: 3, h: 18, rx: 0.8, ink: 'plateEdge', rotate },
  { kind: 'fill', x, y: 8 + dy, w: 4, h: 22, rx: 1, ink: 'plate', rotate },
  { kind: 'fill', x: x + 1.2, y: 10.5 + dy, w: 1.2, h: 17, rx: 0.5, ink: 'highlight', opacity: 0.55, rotate },
]

/** The brand mark: a loaded bar standing on a jack. Flat, so it holds at the size of a tab icon. */
export const BARBELL: BarbellMarkData = {
  viewBox: '0 0 40 40',
  shapes: [
    { kind: 'stroke', d: 'M12 34 L20 19 L28 34', ink: 'bar', width: 4, cap: 'butt' },
    { kind: 'fill', x: 2, y: 13, w: 36, h: 4, rx: 0, ink: 'bar' },
    { kind: 'fill', x: 5, y: 5, w: 5, h: 20, rx: 1, ink: 'plate' },
    { kind: 'fill', x: 30, y: 5, w: 5, h: 20, rx: 1, ink: 'plate' },
  ],
}

// The failure mark: a tilted bar that lost a plate, which lies below it.
const TILT = [-16, 20, 20] as const
const FALLEN = [-6, 30, 32] as const

export const BARBELL_DROPPED: BarbellMarkData = {
  viewBox: '0 0 40 40',
  shapes: [
    { kind: 'stroke', d: 'M7 21 L33 21', ink: 'bar', width: 2.6, cap: 'round', rotate: TILT },
    // Plates stay on both ends so the silhouette still reads "barbell" at 44px.
    ...plates(8, 5, 2, TILT),
    // The high end is down to its last plate; the one that slid off lies below.
    { kind: 'fill', x: 30, y: 12, w: 3, h: 18, rx: 0.8, ink: 'plateEdge', rotate: TILT },
    { kind: 'fill', x: 26.5, y: 31, w: 10, h: 3.4, rx: 1.7, ink: 'plate', rotate: FALLEN },
    { kind: 'fill', x: 28, y: 31.8, w: 7, h: 1.2, rx: 0.6, ink: 'highlight', opacity: 0.5, rotate: FALLEN },
  ],
}
