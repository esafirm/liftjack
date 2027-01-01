import { Pressable, Text } from 'react-native'
import { part } from '../../lib/pageTransition'
import { interactive } from './interaction'

// The one thing to do on a screen. `quiet` is for a screen where waiting is the thing to do.
export function HeroButton({ title, onPress, quiet = false, testID }: {
  title: string
  onPress: () => void
  quiet?: boolean
  testID?: string
}) {
  return (
    <Pressable
      testID={testID}
      {...part('cta')}
      onPress={onPress}
      accessibilityRole="button"
      className={`min-h-[72px] w-full items-center justify-center rounded-xl px-4 active:opacity-80 ${quiet ? 'bg-surface-muted' : 'bg-primary'} ${interactive(quiet ? 'hover:bg-surface-border' : 'hover:bg-primary-hover')}`}
    >
      <Text className={`text-center font-sans-semibold text-[21px] ${quiet ? 'text-tx-primary' : 'text-tx-inverse'}`}>{title}</Text>
    </Pressable>
  )
}
