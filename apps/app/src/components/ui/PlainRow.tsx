import { Pressable } from 'react-native'
import { router, type Href } from 'expo-router'
import { useTheme } from '../../theme/useTheme'
import { haptic } from '../../lib/haptics'
import { Icon } from './Icon'
import { interactive } from './interaction'
import { linkProps } from './link'
import { ChevronRight } from './icons'
import { AppText } from './Typography'

/** A way to another page: its name, and nothing around it. */
export function PlainRow({ label, href }: { label: string; href: Href & string }) {
  const { colors } = useTheme()
  return (
    <Pressable
      {...linkProps(href, () => { haptic.select(); router.navigate(href) })}
      className={`min-h-14 flex-row items-center justify-between gap-3 active:opacity-60 ${interactive('hover:opacity-80')}`}
    >
      <AppText className="min-w-0 flex-1 text-xl">{label}</AppText>
      <Icon icon={ChevronRight} size={20} color={colors.txMuted} />
    </Pressable>
  )
}
