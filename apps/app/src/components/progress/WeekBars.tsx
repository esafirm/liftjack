import { useState } from 'react'
import { Platform, View } from 'react-native'
import { ChartTooltip } from '../ui'

const WEB = Platform.OS === 'web'

/** A bar per week, the current one last and the brightest. An empty week keeps its place. */
export function WeekBars({ counts, label, describe, height = 96 }: {
  counts: number[]
  label: string
  describe: (i: number) => string[]
  height?: number
}) {
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const most = Math.max(...counts, 1)
  const lit = selected ?? counts.length - 1
  const tall = (n: number) => (n > 0 ? Math.max(8, (n / most) * height) : 3)
  return (
    <View accessible={!WEB} accessibilityRole={WEB ? undefined : 'image'} accessibilityLabel={WEB ? undefined : label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View className="flex-row items-end gap-1.5" style={{ height }}>
        {counts.map((n, i) => (
          <View key={i} className={`flex-1 rounded-[3px] ${i === lit ? 'bg-tx-primary' : 'bg-tx-muted'}`} style={{ height: tall(n), opacity: i === lit ? 1 : 0.55 }} />
        ))}
      </View>
      <ChartTooltip label={label} points={counts.map((n, i) => ({ x: ((i + 0.5) / counts.length) * width, y: height - tall(n) }))} width={width} height={height} describe={describe} selected={selected} onSelect={setSelected} />
    </View>
  )
}
