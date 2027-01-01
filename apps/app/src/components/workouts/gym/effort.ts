import type { TFunction } from 'i18next'
import { formatDuration, formatNumber, metersToDisplay, setInputs, type TrackingType } from '@liftjack/shared'

export interface Effort {
  /** In the display unit. */
  weight: number
  reps: number
  duration: number
  distance: number
}

// What a set asks for, the number that matters most first: the weight, or the time or the
// distance of an exercise without one. A weight nobody set is left out.
export function effortParts(type: TrackingType, e: Effort, unit: string, t: TFunction): { value: string; unit: string }[] {
  const has = setInputs(type)
  const reps = { value: String(e.reps), unit: t('common.count.reps', { count: e.reps }).replace(/^\s*[\d.,]+\s*/, '') }
  const weight = { value: formatNumber(e.weight, { decimals: 2 }), unit }
  return [
    ...(has.reps ? (has.weight && (e.weight > 0 || !(e.reps > 0)) ? [weight, reps] : [reps]) : []),
    ...(has.distance ? [{ value: formatNumber(metersToDisplay(e.distance, unit), { decimals: 2 }), unit: unit === 'kg' ? 'km' : 'mi' }] : []),
    ...(has.duration ? [{ value: formatDuration(e.duration) || '0:00', unit: '' }] : []),
    ...(!has.reps && has.weight && e.weight > 0 ? [weight] : []),
  ]
}

export const effortLine = (parts: { value: string; unit: string }[]) => parts.map((p) => `${p.value} ${p.unit}`.trim()).join(', ')
