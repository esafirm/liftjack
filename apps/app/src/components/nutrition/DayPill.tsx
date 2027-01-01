import { View } from 'react-native'
import { AppText, DateInput } from '../ui'

export interface DayPillProps {
  dayLabel: string
  yearLabel?: string
  value: string
  onChange: (v: string) => void
}

// The day being read; tapping it opens the platform's date picker. DateInput's own field is hidden
// so the words can say Today or Yesterday, while its picker and last day stay.
export function DayPill({ dayLabel, yearLabel, value, onChange }: DayPillProps) {
  return (
    <View>
      <View pointerEvents="none" className="flex-row items-center justify-center gap-2 py-2.5">
        <AppText variant="bodySemibold">{dayLabel}</AppText>
        {yearLabel ? <AppText variant="caption" color="muted">{yearLabel}</AppText> : null}
      </View>
      {/* Transparent picker overlay over the words */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0 }}>
        <DateInput value={value} onChange={onChange} maximumDate={new Date()} />
      </View>
    </View>
  )
}
