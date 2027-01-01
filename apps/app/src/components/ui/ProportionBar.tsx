import { Platform, View } from 'react-native'

export type ProportionTone = 'success' | 'info' | 'warning'

// Literal class strings so Tailwind sees them.
const FILL: Record<ProportionTone, string> = { success: 'bg-tx-muted/50', info: 'bg-tx-muted', warning: 'bg-primary' }

const HIDDEN =
  Platform.OS === 'web'
    ? { 'aria-hidden': true }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const }

// The share of each part of a whole, as one bar and nothing else. It is decorative and
// hidden from assistive tech: the counts printed beside it are the content, and colour alone
// never carries them.
export function ProportionBar({ segments }: { segments: readonly { tone: ProportionTone; amount: number }[] }) {
  return (
    <View {...HIDDEN} className="h-1 flex-row gap-0.5 bg-surface-muted">
      {segments.filter((s) => s.amount > 0).map((s) => (
        <View key={s.tone} className={FILL[s.tone]} style={{ flexGrow: s.amount, flexBasis: 0 }} />
      ))}
    </View>
  )
}
