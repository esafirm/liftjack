import { useWindowDimensions, View } from 'react-native'
import { COMPACT_MAX_FONT_SCALE } from './interaction'
import { AppText } from './Typography'

interface Props {
  /** Already formatted for the reader. */
  value: string
  /** Set smaller after the value ("lb"). */
  unit?: string
  label: string
}

// One figure over its name. A row of up to three shares the width. adjustsFontSizeToFit does not
// shrink on web, so a 320px row gets a smaller figure outright.
export function StatTile({ value, unit, label }: Props) {
  const narrow = useWindowDimensions().width < 360
  const size = narrow ? 22 : 28
  return (
    <View accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`} className="min-w-0 flex-1">
      <AppText variant="numeric" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: size, lineHeight: size + 6 }}>
        {value}
        {unit ? <AppText variant="caption" color="muted"> {unit}</AppText> : null}
      </AppText>
      <AppText variant="caption" color="muted" numberOfLines={2} maxFontSizeMultiplier={COMPACT_MAX_FONT_SCALE}>{label}</AppText>
    </View>
  )
}
