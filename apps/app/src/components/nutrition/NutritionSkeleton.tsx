import { Platform, View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { PageHeader, Screen, Skeleton, SkeletonList, SkeletonStatRow } from '../ui'
import { useBreakpoint } from '../../lib/useBreakpoint'

// The Food page while it loads: each part in its own place, under the real title.
export function NutritionSkeleton() {
  const { t } = useTranslation()
  const { lg } = useBreakpoint()
  if (Platform.OS === 'web' && lg) return <WideNutritionSkeleton />
  return (
    <Screen>
      <View className="gap-4 py-4">
        <PageHeader title={t('food.page.title')} action={<Skeleton width={92} height={32} radius={10} />} />

        {/* Diary / Trends switch */}
        <Skeleton width={160} height={28} />

        {/* Date navigator */}
        <DateNavPlaceholder />

        {/* Calories and macros */}
        <SummaryPlaceholder />

        {/* Today's Food — label, count and a few rows */}
        <View className="mt-2 gap-2">
          <FoodListPlaceholder />
        </View>
      </View>
    </Screen>
  )
}

// The wide web diary (nutrition/index.tsx): the switch and the date navigator in one
// toolbar, then the food list beside the 360px totals column, so loading does not reflow.
function WideNutritionSkeleton() {
  const { t } = useTranslation()
  return (
    <Screen maxWidth="wide">
      <View className="gap-6 pt-4">
        <PageHeader title={t('food.page.title')} action={<Skeleton width={40} height={40} radius={12} />} />
        <View className="flex-row items-center justify-between gap-6">
          <Skeleton width={160} height={28} />
          <View style={{ width: 360 }}><DateNavPlaceholder /></View>
        </View>
        <View className="flex-row items-start gap-6">
          <View className="min-w-0 flex-1 gap-2">
            <FoodListPlaceholder />
          </View>
          <View style={{ width: 360 }}><SummaryPlaceholder /></View>
        </View>
      </View>
    </Screen>
  )
}

function DateNavPlaceholder() {
  return (
    <View className="flex-row items-center gap-2">
      <Skeleton width={44} height={44} radius={12} />
      <View className="flex-1"><Skeleton height={40} radius={12} /></View>
      <Skeleton width={44} height={44} radius={12} />
    </View>
  )
}

function SummaryPlaceholder() {
  return (
    <View className="gap-6">
      <View className="gap-3">
        <Skeleton width={200} height={60} />
        <Skeleton height={6} radius={999} />
      </View>
      <SkeletonStatRow />
    </View>
  )
}

function FoodListPlaceholder() {
  return (
    <>
      <View className="flex-row items-center justify-between">
        <Skeleton width={120} height={20} />
        <Skeleton width={54} height={12} />
      </View>
      <SkeletonList count={4} />
    </>
  )
}
