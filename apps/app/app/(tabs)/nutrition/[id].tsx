import { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { AlertCircle, Pencil, Trash2 } from '../../../src/components/ui/icons'
import { entryToResult, formatLoggedAmount, isNotFound, uiMessage, useAsyncAction, useFavorites, entryDay, type FoodLog, formatDay, useTranslation, type UiMessage } from '@liftjack/shared'
import {
  AppText, Button, ConfirmSheet, ErrorState, IconButton, DetailPage, Screen, Toast, deleteConfirmProps,
} from '../../../src/components/ui'
import {
  mealLabel, type Meal,
} from '../../../src/components/nutrition/nutritionMeta'
import { MacroFigures } from '../../../src/components/nutrition/MacroFigures'
import { FavoriteStar } from '../../../src/components/nutrition/FoodResultRow'
import { client } from '../../../src/lib/liftjack'
import { useSessionPillInset } from '../../../src/components/workouts/SessionPill'

// Read-only view of a logged food entry, matching the weight/[id] · workouts/[id] idiom:
// back-nav on the left, Edit (pencil) + Delete (trash) icons top-right. Edit hands off to
// the shared log flow in edit mode; Delete routes through the ConfirmSheet. The dashboard
// refetches on focus, so a delete/edit here is reflected when we pop back.
export default function NutritionDetail() {
  const pillInset = useSessionPillInset()
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()

  const [entry, setEntry] = useState<FoodLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<UiMessage | null>(null)
  const [gone, setGone] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [confirming, setConfirming] = useState(false)
  // The star in the header (#138), drawn only once the favourites list has loaded: a
  // failed load leaves it off rather than showing a favourite as not one.
  const favorites = useFavorites(client.savedFoodsAPI)
  const { setSavedFoods } = favorites
  const [favoritesLoaded, setFavoritesLoaded] = useState(false)

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/nutrition'))

  useEffect(() => {
    client.foodAPI.get(Number(id))
      .then(setEntry)
      .catch((err) => {
        setGone(isNotFound(err))
        setError({ key: 'errors.unknown', cause: err })
      })
      .finally(() => setLoading(false))
  }, [id, retryKey])

  useEffect(() => {
    client.savedFoodsAPI.list()
      .then((list) => { setSavedFoods(list); setFavoritesLoaded(true) })
      .catch(() => {})
  }, [setSavedFoods])

  // The catch here just closed up and left the screen unchanged, which is
  // indistinguishable from a tap that never registered. It says why now.
  const remove = useAsyncAction(async () => {
    if (!entry) return
    await client.foodAPI.delete(entry.id)
    goBack() // the dashboard refetches on focus
  }, t('food.entry.deleteFailed'))

  if (loading) return <DetailPage loading back={{ onPress: goBack, label: t('food.entry.backToNutrition') }} statCount={4} />

  if (error || !entry) {
    return (
      <Screen maxWidth="medium">
        <View className="flex-1 py-4">
          <ErrorState
            size="page"
            title={t('food.entry.loadFailed')}
            message={error ? uiMessage(error) : t('food.entry.gone')}
            onRetry={error && !gone ? () => { setError(null); setRetryKey((k) => k + 1) } : undefined}
            secondary={<Button title={t('food.entry.backToNutrition')} variant="secondary" onPress={goBack} />}
          />
        </View>
      </Screen>
    )
  }

  // Starred as the food it is: entryToResult divides the logged amount back down to one
  // serving, which is what a favourite stores, so the star matches the same food on the
  // Recent, Favorites and Search tabs.
  const food = entryToResult(entry)
  const toggleFavorite = async () => {
    const done = await favorites.toggle(food)
    if (done === 'added') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    else if (done === 'removed') Haptics.selectionAsync().catch(() => {})
  }

  const meal = entry.meal as Meal
  // Spec-list rows (MFP / Lose It convention): serving size, amount, meal, logged.
  const specRows: { label: string; value: string; tabular?: boolean }[] = [
    ...(entry.serving_size ? [{ label: t('food.entry.servingSize'), value: entry.serving_size }] : []),
    // In the unit it was logged in — "15 ml", not "0.15 servings" (#171).
    { label: t('food.entry.amount'), value: formatLoggedAmount(entry), tabular: true },
    { label: t('food.entry.meal'), value: mealLabel(meal) },
    { label: t('food.entry.logged'), value: formatDay(entryDay(entry), 'weekdayMonthDayYear') },
  ]

  return (
    <DetailPage
      inset={pillInset}
      title={entry.name}
      back={{ onPress: goBack, label: t('food.entry.backToNutrition') }}
      action={
        <View className="flex-row items-center gap-2">
          {favoritesLoaded ? (
            <FavoriteStar
              size="header"
              favorited={favorites.favoriteOf(food) !== undefined}
              busy={favorites.isToggling(food)}
              name={entry.name}
              onPress={toggleFavorite}
            />
          ) : null}
          <Button size="sm" variant="secondary" icon={Pencil} title={t('common.edit')} onPress={() => router.push(`/nutrition/log?edit=${entry.id}`)} />
          <IconButton icon={Trash2} variant="danger" size="sm" label={t('food.entry.deleteLabel')} onPress={() => setConfirming(true)} disabled={remove.busy} />
        </View>
      }
      overlay={<>
        <ConfirmSheet
          {...deleteConfirmProps({ title: t('food.entry.deleteTitle'), name: entry.name })}
          open={confirming}
          busy={remove.busy}
          error={remove.error}
          onConfirm={() => { void remove.run() }}
          onCancel={() => { setConfirming(false); remove.reset() }}
        />
        {favorites.error ? <Toast variant="error" icon={AlertCircle} title={favorites.error} onDismiss={() => favorites.setError(null)} /> : null}
      </>}
    >
      {entry.image_url ? <Image source={{ uri: entry.image_url }} className="h-44 w-full rounded-xl" resizeMode="cover" /> : null}

      <View className="flex-row items-baseline gap-2">
        <AppText variant="display" style={{ fontSize: 62, lineHeight: 64, letterSpacing: -2.5, fontVariant: ['tabular-nums'] }}>{Math.round(entry.calories)}</AppText>
        <AppText color="muted" className="text-lg">kcal</AppText>
      </View>
      <MacroFigures values={{ protein: entry.protein, carbs: entry.carbs, fat: entry.fat, fiber: entry.fiber ?? 0 }} />

      {/* Details — spec list (label → value), the convention in MFP / Lose It. */}
      <View>
        {specRows.map((r, i) => (
          <View key={r.label} className={`flex-row items-center justify-between gap-4 border-t border-surface-border py-3.5`}>
            <AppText variant="body" color="muted">{r.label}</AppText>
            <AppText variant="bodySemibold" numberOfLines={1} style={r.tabular ? { fontVariant: ['tabular-nums'] } : undefined}>{r.value}</AppText>
          </View>
        ))}
      </View>
    </DetailPage>
  )
}
