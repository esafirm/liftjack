import { View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { useBreakpoint } from '../../lib/useBreakpoint'
import { Card, PageHeader, Screen, Skeleton, SkeletonList, SkeletonStatRow } from '../ui'

// The Weight page while it loads: each part in its own place, under the real title.
// wide: the screen's wide web layout (figures and trend left, log and history right; from
// xl the hero and the tiles share a row).
export function WeightSkeleton({ wide = false }: { wide?: boolean }) {
  const { t } = useTranslation()
  const { xl } = useBreakpoint()
  const header = <PageHeader title={t('weight.title')} />

  // Log card: title row · stepper input · add date/note · button
  const logCard = (
    <Card className="gap-4">
      <Skeleton width={110} height={20} />
      <Skeleton height={86} radius={12} />
      <Skeleton height={44} radius={12} />
      <Skeleton height={56} radius={16} />
    </Card>
  )

  // Current-weight hero
  const hero = (
    <View className="gap-3">
      <Skeleton width={170} height={60} />
      <Skeleton width={130} height={16} />
    </View>
  )

  // Trend chart: title + period pill + plot
  const chart = (
    <Card>
      <View className="mb-3 flex-row items-center justify-between">
        <Skeleton width={60} height={16} />
        <Skeleton width={132} height={20} />
      </View>
      <Skeleton height={wide ? 280 : 180} radius={12} />
    </Card>
  )

  if (wide) {
    return (
      <Screen maxWidth="wide">
        <View className="gap-6 py-4">
          {header}
          <View className="flex-row items-start gap-6">
            <View className="min-w-0 flex-1 gap-5">
              {xl ? (
                <View className="flex-row gap-3">
                  <View style={{ flex: 2 }}>{hero}</View>
                  <View style={{ flex: 3 }}><SkeletonStatRow count={3} /></View>
                </View>
              ) : (
                <>
                  {hero}
                  <SkeletonStatRow count={3} />
                </>
              )}
              {chart}
            </View>
            <View style={{ width: 360 }} className="gap-5">
              {logCard}
              <View className="gap-4">
                <Skeleton width={72} height={14} />
                <SkeletonList count={4} />
              </View>
            </View>
          </View>
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <View className="gap-5 py-4">
        {header}
        {hero}
        {logCard}
        {chart}
        <SkeletonStatRow count={3} />

        {/* History heading */}
        <Skeleton width={72} height={14} />
      </View>

      {/* History rows */}
      <SkeletonList count={4} />
    </Screen>
  )
}
