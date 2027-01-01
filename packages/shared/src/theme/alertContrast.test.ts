import { semanticInk, palette, surfaces, type SemanticTone } from './tokens'

// Feedback text must clear WCAG AA (4.5:1) on the plain surfaces and on the tint an error is shown
// on, in both themes.

const AA_NORMAL_TEXT = 4.5
// The two tint strengths the alert idiom uses: the surface fill, and the slightly
// stronger fill used for a button sitting inside one (the duplicate-log confirm).
const TINTS = [0.1, 0.2]

const channel = (c: number): number => {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

const luminance = (hex: string): number => {
  const [r, g, b] = rgb(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// What a translucent tint actually looks like once the card behind it is composited in.
// Contrast is a property of rendered pixels, not of the colour you typed.
const flatten = (tint: string, alpha: number, behind: string): string => {
  const [tr, tg, tb] = rgb(tint)
  const [br, bg, bb] = rgb(behind)
  const mix = (t: number, b: number) => Math.round(t * alpha + b * (1 - alpha))
  return `#${[mix(tr, br), mix(tg, bg), mix(tb, bb)]
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`
}

const VARIANTS = Object.keys(semanticInk.light) as SemanticTone[]
const MODES = ['light', 'dark'] as const

describe('feedback surfaces are legible in both themes', () => {
  for (const mode of MODES) {
    for (const alpha of TINTS) {
      it(`${mode}: error text on a ${alpha * 100}% tint`, () => {
        const background = flatten(palette.error[500], alpha, surfaces[mode].raised)
        expect(contrast(semanticInk[mode].error, background)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT)
      })
    }
  }

  for (const mode of MODES) {
    for (const surface of ['base', 'raised'] as const) {
      for (const variant of VARIANTS) {
        it(`${mode}: ${variant} text on the plain ${surface} surface`, () => {
          const ratio = contrast(semanticInk[mode][variant], surfaces[mode][surface])
          expect(ratio).toBeGreaterThanOrEqual(AA_NORMAL_TEXT)
        })
      }
    }
  }

  // The pairing has to be a pair. If someone "simplifies" this to one shade for both
  // themes, one of them drops below AA — that is the whole reason the map is shaped this
  // way, and it is worth failing loudly rather than rediscovering it.
  it('cannot be collapsed to a single shade per variant', () => {
    for (const variant of VARIANTS) {
      expect(semanticInk.light[variant]).not.toBe(semanticInk.dark[variant])
    }
  })
})
