import { View } from 'react-native'
import { AppText } from '../ui'
import { DateInput } from '../ui/DateInput.web'
import type { DayPillProps } from './DayPill'

// Web: the words are the face of DateInput.web, so its date picker lies over them and its focus
// ring is drawn around them.
export function DayPill({ dayLabel, yearLabel, value, onChange }: DayPillProps) {
  return (
    <DateInput value={value} onChange={onChange} maximumDate={new Date()}>
      <View className="flex-row items-center justify-center gap-2 py-2.5">
        <AppText variant="bodySemibold">{dayLabel}</AppText>
        {yearLabel ? <AppText variant="caption" color="muted">{yearLabel}</AppText> : null}
      </View>
    </DateInput>
  )
}
