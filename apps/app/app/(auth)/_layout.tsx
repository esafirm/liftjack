import { Stack } from 'expo-router'
import { useTheme } from '../../src/theme/useTheme'

// Where a signed-out person lands. Without it expo-router takes the shortest route name of the group.
export const unstable_settings = { anchor: 'login' }

export default function AuthLayout() {
  const { colors } = useTheme()
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.base },
      }}
    />
  )
}
