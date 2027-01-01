import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Screen } from './Screen'
import { PageHeader } from './PageHeader'
import { Skeleton, SkeletonList, SkeletonStatRow } from './Skeleton'
import { useCardGrid } from './useCardGrid'

interface Props {
  /** Real page title — the header is a live control, not a placeholder. */
  title: string
  /** Real header action (e.g. the New/Log IconButton) — live immediately. */
  action?: ReactNode
  /** Placeholder figures above the list. */
  statCount?: number
  /** Show a search-bar placeholder under the stats. */
  search?: boolean
  /** Real content that must not wait for the load (Workouts: workouts queued on the phone). */
  above?: ReactNode
  /** Docked over the screen, like a toast. */
  overlay?: ReactNode
  /** Placeholder rows. */
  rows?: number
}

// A list page while it loads: its title and action are real at once, the figures, search and rows
// are placeholders in their own places.
export function ListScreenSkeleton({ title, action, statCount = 3, search = true, rows = 6, above, overlay }: Props) {
  // The same column and search width as the loaded list on a wide screen, so it does not jump.
  const { wide } = useCardGrid({ lg: 2 })
  return (
    <Screen maxWidth={wide ? 'wide' : undefined}>
      {/* Clipped to the screen so an overlay docks at the viewport's bottom, not the placeholders'. */}
      <View className="flex-1 overflow-hidden">
      <View className="gap-5 py-4">
        <PageHeader title={title} action={action} />
        {above}
        {statCount > 0 ? <SkeletonStatRow count={statCount} /> : null}
        {search ? <Skeleton height={48} radius={8} /> : null}
      </View>
      <SkeletonList count={rows} />
      </View>
      {overlay}
    </Screen>
  )
}
