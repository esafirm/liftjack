import { ReactNode } from 'react'
import { Text as RNText, TextProps, TextStyle } from 'react-native'
import { semanticInk, type SemanticTone } from '@liftjack/shared'
import { useTheme } from '../../theme/useTheme'

// The ONLY sanctioned way to render text. The font (Archivo, a little wide, in assets/fonts) is
// loaded per weight in app/_layout.tsx, and each weight is a separate fontFamily, so bare
// `font-bold`/`font-semibold` classNames silently fall back to the SYSTEM font. Routing all text
// through these variants is what puts the loaded font on screen.

export type TextVariant =
  | 'display' // hero / brand moments
  | 'page' // page titles — the H1
  | 'title' // a sheet's or a big section's title
  | 'heading' // card / modal headings
  | 'subheading' // row titles, small headings
  | 'body' // default copy
  | 'bodySemibold' // emphasized copy, button-ish text
  | 'caption' // secondary small print
  | 'label' // small labels above fields/sections
  | 'numeric' // big metric values

export type TextColor =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'brand'
  | 'success'
  | 'warning'
  | 'error'
  | 'white'

const VARIANT: Record<TextVariant, string> = {
  display: 'font-display-heavy text-[32px] tracking-tight',
  page: 'font-display text-[34px] leading-[38px] tracking-tight',
  title: 'font-display text-[26px] leading-[30px] tracking-tight',
  heading: 'font-display text-[20px] leading-[26px]',
  subheading: 'font-sans-bold text-[17px] leading-[22px]',
  body: 'font-sans text-base',
  bodySemibold: 'font-sans-semibold text-base',
  caption: 'font-sans text-[13px] leading-[18px]',
  label: 'font-sans-semibold text-[13px]',
  numeric: 'font-display-heavy text-3xl',
}

// Headings are real headings on both platforms: react-native-web renders role=heading +
// aria-level as <h1>/<h2>, native maps role=heading to the header accessibility trait.
const HEADING_LEVEL: Partial<Record<TextVariant, 1 | 2>> = { page: 1, title: 1, heading: 2 }

const COLOR: Record<TextColor, string> = {
  primary: 'text-tx-primary',
  secondary: 'text-tx-secondary',
  muted: 'text-tx-muted',
  inverse: 'text-tx-inverse',
  brand: '',
  success: '',
  warning: '',
  error: '',
  white: 'text-white',
}

// The four semantic colours resolve per theme rather than to a fixed shade. They
// used to be text-error-400 and friends, which measure 2.8:1 (error) and 1.5:1
// (warning) on a light card, below WCAG AA — and mobile is light-first, so every
// field error and destructive label in the app was failing it. semanticInk is the
// one place those pairings are decided, and alertContrast.test.ts fails the build if
// any of them stops clearing AA.
const SEMANTIC: Partial<Record<TextColor, SemanticTone>> = {
  brand: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
}

// Small print defaults to the softer text color so callers don't have to repeat it.
const DEFAULT_COLOR: Record<TextVariant, TextColor> = {
  display: 'primary',
  page: 'primary',
  title: 'primary',
  heading: 'primary',
  subheading: 'primary',
  body: 'primary',
  bodySemibold: 'primary',
  caption: 'secondary',
  label: 'secondary',
  numeric: 'primary',
}

// `fontVariant` has no NativeWind utility, so numeric gets it inline — tabular digits
// stop metric values from jittering as they tick.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] }

export interface AppTextProps extends TextProps {
  variant?: TextVariant
  color?: TextColor
  className?: string
  children?: ReactNode
  // Overrides the outline level without changing the look: a sheet's title keeps the
  // `title` size but is an h2, so the screen underneath keeps its one h1. Section titles are 2,
  // groups inside a section 3. Never accessibilityRole="header": react-native-web gives it no
  // level, which reads as a second h1.
  headingLevel?: 1 | 2 | 3
}

export function AppText({
  variant = 'body',
  color,
  className = '',
  style,
  headingLevel,
  ...rest
}: AppTextProps) {
  const { isDark } = useTheme()
  const key = color ?? DEFAULT_COLOR[variant]
  const tone = SEMANTIC[key]
  const inkStyle: TextStyle | undefined = tone
    ? { color: semanticInk[isDark ? 'dark' : 'light'][tone] }
    : undefined
  const styles = [variant === 'numeric' ? TABULAR : undefined, inkStyle, style].filter(Boolean)
  const level = headingLevel ?? HEADING_LEVEL[variant]
  return (
    <RNText
      role={level ? 'heading' : undefined}
      aria-level={level}
      className={`${VARIANT[variant]} ${COLOR[key]} ${className}`}
      style={styles}
      {...rest}
    />
  )
}

// Convenience wrappers so call sites read like a type scale, not a prop soup.
type VariantlessProps = Omit<AppTextProps, 'variant'>

export function Body(props: VariantlessProps) {
  return <AppText variant="body" {...props} />
}

export function Label(props: VariantlessProps) {
  return <AppText variant="label" {...props} />
}

// Muted deliberately does NOT set a font size: existing callers size it via
// className (`text-xs`, etc.), and stacking a variant size class against theirs
// would leave the winner to stylesheet order rather than intent.
export function Muted({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <RNText className={`font-sans text-tx-secondary ${className}`}>{children}</RNText>
}
