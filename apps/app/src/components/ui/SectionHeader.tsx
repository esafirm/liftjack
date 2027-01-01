import { ReactNode } from 'react'
import { View } from 'react-native'
import { AppText } from './Typography'

// A section's name, with an optional right slot (a count, a "See all" link).
export function SectionHeader({ title, right, className = '' }: { title: string; right?: ReactNode; className?: string }) {
  return (
    // z-10: a link in the right slot pads out past the header, over what follows it.
    <View className={`z-10 flex-row items-center justify-between ${className}`}>
      <AppText variant="heading">{title}</AppText>
      {right ? <View>{right}</View> : null}
    </View>
  )
}
