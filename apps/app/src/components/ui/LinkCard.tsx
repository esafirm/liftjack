import { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { part } from '../../lib/pageTransition'
import { interactive, PRESS } from './interaction'
import { linkProps } from './link'

interface Props {
  href: string
  onPress: () => void
  /** The link's accessible name: what the row opens. */
  label: string
  children: ReactNode
  /** Buttons beside the content, outside the link. */
  actions?: ReactNode
}

/** A row of a list, divided from the next by a hairline. */
export const LIST_ROW = 'min-h-[76px] flex-row items-center gap-3 border-b border-surface-border py-4'

// The web form of a list row that opens a page. A link cannot hold the row's own buttons (a
// button inside an <a> is invalid and axe flags it), so the link is laid over the whole row
// and the buttons sit above it as siblings: the "pseudo-content trick" from
// https://inclusive-components.design/cards/. The content lets clicks through to the link.
export function LinkCard({ href, onPress, label, children, actions }: Props) {
  return (
    <View {...part('row')} className={`group ${LIST_ROW}`}>
      <Pressable
        {...linkProps(href, onPress)}
        accessibilityLabel={label}
        // Past the text on both sides, so the tint has room around it.
        style={{ position: 'absolute', top: 0, bottom: 0, left: -12, right: -12 }}
        // The overlay is the only pressable, so the pressed state is a tint on it, under the content.
        className={`rounded-xl ${PRESS.row} ${interactive('hover:bg-surface-muted/60', { inset: true })}`}
      />
      <View style={{ pointerEvents: 'none' }} className="min-w-0 flex-1 flex-row items-center gap-3">
        {children}
      </View>
      {actions}
    </View>
  )
}
