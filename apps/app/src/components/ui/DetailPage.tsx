import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { openedTitle } from '../../lib/pageTransition'
import { scrollBleed } from './ContentColumn'
import { PageHeader, type PageHeaderProps } from './PageHeader'
import { Screen } from './Screen'
import { Skeleton, SkeletonList, SkeletonStatRow } from './Skeleton'

interface Props extends Pick<PageHeaderProps, 'title' | 'subtitle' | 'action' | 'back'> {
  /** Placeholders in place of `children`, under the name of the row that opened the page. Render
   *  the loaded page with this same component: the title then stays the one element that is
   *  travelling there (lib/pageTransition.web.ts). */
  loading?: boolean
  statCount?: number
  /** Room under the content, for the bar of a running workout. */
  inset?: number
  children?: ReactNode
  /** Sheets and toasts, outside the scroller. */
  overlay?: ReactNode
}

// A page about one thing: a workout, a program, a weigh-in, a food.
export function DetailPage({ title, subtitle, action, back, loading = false, statCount = 0, inset = 0, children, overlay }: Props) {
  const name = loading ? title ?? openedTitle() : title
  return (
    <Screen maxWidth="medium">
      <ScrollView style={scrollBleed} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 + inset }}>
        <View className="gap-5 py-4">
          <PageHeader title={name} subtitle={loading && !name ? <Skeleton width={200} height={30} /> : subtitle} action={action} back={back} />
          {loading ? (
            <>
              {statCount > 0 ? <SkeletonStatRow count={statCount} /> : null}
              <SkeletonList count={4} avatar={false} lines={2} trailing={false} />
            </>
          ) : children}
        </View>
      </ScrollView>
      {overlay}
    </Screen>
  )
}
