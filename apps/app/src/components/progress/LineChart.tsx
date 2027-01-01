import { useState } from 'react'
import { Platform, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { ChartTooltip } from '../ui'
import { useTheme } from '../../theme/useTheme'

const WEB = Platform.OS === 'web'
const PAD = 7

/** One line and where it ended. What it says is in words next to it, and per point for a pointer. */
export function LineChart({ values, label, describe, height = 150 }: {
  values: number[]
  label: string
  describe: (i: number) => string[]
  height?: number
}) {
  const { colors } = useTheme()
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const low = Math.min(...values)
  const range = Math.max(...values) - low || 1
  const points = values.map((v, i) => ({
    x: PAD + (values.length > 1 ? i / (values.length - 1) : 1) * (width - PAD * 2),
    y: values.length > 1 ? PAD + (1 - (v - low) / range) * (height - PAD * 2) : height / 2,
  }))
  const at = points[selected ?? points.length - 1]
  return (
    <View accessible={!WEB} accessibilityRole={WEB ? undefined : 'image'} accessibilityLabel={WEB ? undefined : label} style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && at ? (
        <>
          <Svg width={width} height={height}>
            <Path d={points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')} fill="none" stroke={colors.txPrimary} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={at.x} cy={at.y} r={6} fill={colors.txPrimary} />
          </Svg>
          <ChartTooltip label={label} points={points} width={width} height={height} describe={describe} selected={selected} onSelect={setSelected} />
        </>
      ) : null}
    </View>
  )
}
