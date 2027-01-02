import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Platform, Pressable, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronRight, Plus } from '../ui/icons'
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated'
import {
  EXERCISE_PAGE_SIZE, EXERCISE_SEARCH_DEBOUNCE_MS,
  activeFilterCount, emptyFilters, exerciseBrowseFiltered, exerciseBrowseParams, exerciseCatalogEmpty, exerciseNameFromQuery,
  exerciseFilterGroups, hasEquipmentToShow, setFilter, useTranslation,
  type Exercise, type FilterValues,
} from '@liftjack/shared'
import {
  ActiveFilters, AppText, Button, EmptyState, ErrorState, FilterButton, FilterSheet, IconButton,
  PageHeader, SearchField, Skeleton, interactive, linkProps, scrollBleed, useCardGrid,
} from '../ui'
import { client } from '../../lib/liftjack'
import { useMyExercises } from '../../hooks/useMyExercises'
import { useServerInfiniteList } from '../../hooks/useServerInfiniteList'
import { rememberExercise } from '../../lib/knownExercises'
import { part } from '../../lib/pageTransition'
import { useTheme } from '../../theme/useTheme'
import { equipmentLabel, muscleChipLabel, muscleLabel } from '../../utils/exerciseUtils'
import { ExerciseImage } from './ExerciseImage'
import { PRESS } from '../ui/interaction'
import { useSessionPillInset } from './SessionPill'
import { CustomBadge } from './CustomBadge'
import { ExerciseGroupHeading } from './ExerciseGroupHeading'
import { MyExercisesRetry } from './MyExercisesRetry'

// The custom group above the catalog: this many rows at most, and past it a "See all" row.
const MY_GROUP_FETCH = 6
const MY_GROUP_SHOWN = 5

const exercisePath = (id: number) => `/workouts/exercise/${id}`
const exerciseHref = (id: number) => exercisePath(id) as unknown as Href

// Row-shaped placeholders for the first load, so the list fills in rather than popping in
// after a spinner. Same thumbnail size and two text lines as BrowseRow.
function BrowseSkeleton() {
  return (
    <View className="px-6 py-2">
      {Array.from({ length: 8 }, (_, i) => (
        <View key={i} className="flex-row items-center gap-4 py-3">
          <Skeleton width={44} height={44} radius={12} />
          <View className="flex-1 gap-2">
            <Skeleton width="65%" height={14} />
            <Skeleton width="35%" height={11} />
          </View>
        </View>
      ))}
    </View>
  )
}

// Memoised: a keystroke in the search box re-rendered every row (~240) before.
const BrowseRow = memo(function BrowseRow({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation()
  const label = [exercise.name, exercise.is_custom ? t('exercises.custom.badge') : null, muscleChipLabel(exercise.muscle_group), hasEquipmentToShow(exercise.equipment) ? equipmentLabel(exercise.equipment) : null].filter(Boolean).join(', ')
  const facts = [muscleLabel(exercise.muscle_group), hasEquipmentToShow(exercise.equipment) ? equipmentLabel(exercise.equipment) : null].filter(Boolean).join(', ')
  return (
    <Pressable
      accessibilityLabel={label}
      {...linkProps(exercisePath(exercise.id), () => { rememberExercise(exercise); router.push(exerciseHref(exercise.id)) })}
      className={`min-h-[72px] flex-row items-center gap-4 rounded-xl py-3 ${PRESS.row} ${interactive('hover:bg-surface-muted/60', { inset: true })}`}
    >
      <ExerciseImage url={exercise.image_url} muscles={exercise} photo={{ exerciseId: exercise.id, photoId: exercise.photo_id }} />
      <View className="flex-1">
        <AppText {...part('row-title')} variant="subheading" numberOfLines={2} className="self-start">{exercise.name}</AppText>
        <View className="mt-0.5 flex-row items-center gap-2">
          <AppText variant="caption" color="muted" numberOfLines={1} className="shrink capitalize">{facts}</AppText>
          {exercise.is_custom ? <CustomBadge /> : null}
        </View>
      </View>
    </Pressable>
  )
})

// Module-level so a render does not make a new component type, which rebuilt every separator
// on each keystroke.
const RowSeparator = memo(function RowSeparator() {
  return <View className="ml-[60px] h-px bg-surface-border" />
})

// Read-only catalogue, reached from the Workouts tab: look an exercise up and open its page
// without starting a workout. Same server-paged list as the picker, minus the add step, plus
// the muscle and equipment filters the API already takes, behind a filter button.
export function ExerciseBrowser({ initialQuery = '', initialFilters }: { initialQuery?: string; initialFilters?: FilterValues } = {}) {
  const pillInset = useSessionPillInset()
  const { t } = useTranslation()
  const { accent } = useTheme()
  const grid = useCardGrid({ lg: 2, xl: 3 })
  const { wide, cellStyle } = grid
  const renderRow = useCallback(
    ({ item }: { item: Exercise }) => (wide ? <View style={cellStyle}><BrowseRow exercise={item} /></View> : <BrowseRow exercise={item} />),
    [wide, cellStyle],
  )
  const [query, setQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery)
  const [filters, setFilters] = useState<FilterValues>(() => initialFilters ?? emptyFilters(exerciseFilterGroups({ includeMine: true })))
  const [sheetOpen, setSheetOpen] = useState(false)
  // Whether the user has any custom exercise at all, whatever the search: it decides whether
  // "Custom only" is offered in the filter sheet.
  const anyMine = useMyExercises({}, 1)
  const { muscle, equipment, video, show } = filters
  const groups = exerciseFilterGroups({ includeMine: anyMine.items.length > 0 || show === 'mine' })
  const count = activeFilterCount(groups, filters)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), EXERCISE_SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  // On web the URL carries the search and filters, so reload and Back from an exercise restore
  // them (the route seeds from it). setParams replaces the history entry rather than pushing, so
  // Back leaves the page instead of stepping through filter states. The box and the URL change
  // together; only the request waits out the debounce, or opening an exercise inside that
  // window would drop the search. Native has no URL and stays as it was.
  useEffect(() => {
    if (Platform.OS !== 'web') return
    router.setParams({ q: query.trim() || undefined, muscle: muscle ?? undefined, equipment: equipment ?? undefined, video: video ?? undefined, show: show ?? undefined })
  }, [query, muscle, equipment, video, show])

  const filtered = exerciseBrowseFiltered({ query: debouncedQuery, muscle, equipment, video })
  const browseParams = exerciseBrowseParams({ query: debouncedQuery, muscle, equipment, video })
  const my = useMyExercises(browseParams, MY_GROUP_FETCH)
  // A server without custom exercises has no mine=true; the filter can only apply if it is there.
  const mineOn = show === 'mine'
  const mineReload = () => { my.reload(); anyMine.reload() }

  const fetcher = useCallback(
    (offset: number, limit: number) =>
      client.exerciseAPI
        .list({ ...browseParams, ...(mineOn ? { mine: true } : {}), page: offset / limit + 1 })
        .then((data) => data ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [debouncedQuery, muscle, equipment, video, mineOn]
  )

  const {
    items: exercises, loadMore, hasMore, loading, initialLoading, refreshing, staleResults,
    error: listError, retry: retryList, reload,
  } = useServerInfiniteList<Exercise>({
    fetcher,
    pageSize: EXERCISE_PAGE_SIZE,
    deps: [debouncedQuery, muscle, equipment, video, mineOn],
  })

  // Coming back from the create page (or an exercise's page, where one can be renamed or archived)
  // the lists revalidate in place; the first focus is the load that is already under way.
  const refresh = useRef(() => {})
  refresh.current = () => { mineReload(); void reload() }
  const focused = useRef(false)
  useFocusEffect(useCallback(() => {
    if (!focused.current) { focused.current = true; return }
    refresh.current()
  }, []))

  // Eased rather than snapped, so a fresh query reads as the same list updating.
  const fade = useAnimatedStyle(
    () => ({ opacity: withTiming(refreshing ? 0.5 : 1, { duration: 150 }) }),
    [refreshing],
  )
  const resetFilters = () => setFilters(emptyFilters(groups))
  // The hook keeps the previous query's rows when a new query's first page fails; shown as they
  // are they read as its results, so the failure takes their place.
  const shown = staleResults ? [] : exercises
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/workouts'))
  const openCreate = () => {
    const name = exerciseNameFromQuery(query)
    router.push({ pathname: '/workouts/exercise/new', params: name ? { name } : {} } as unknown as Href)
  }
  const myGroup = mineOn ? [] : my.items
  const myShown = myGroup.length >= MY_GROUP_FETCH ? myGroup.slice(0, MY_GROUP_SHOWN) : myGroup
  const hasMyGroup = myShown.length > 0
  const changeFilter = (key: string, value: string | null) => setFilters((f) => setFilter(f, key, value))

  const content = (
    <>
      <View className="px-6 pb-3 pt-3">
        <PageHeader
          back={{ onPress: goBack, label: t('exercises.browse.backToWorkouts') }}
          title={t('exercises.browse.title')}
          action={<IconButton icon={Plus} label={t('exercises.custom.add')} variant="solid" size="md" onPress={openCreate} />}
        />
      </View>

      <View className="flex-row items-center gap-2 px-6 pb-3">
        <View className="flex-1">
          <SearchField value={query} onChangeText={setQuery} placeholder={t('exercises.picker.search')} accessibilityLabel={t('exercises.picker.search')} />
        </View>
        <FilterButton active={count} onPress={() => setSheetOpen(true)} />
      </View>

      {count > 0 ? (
        <View className="pb-2">
          <ActiveFilters groups={groups} values={filters} onRemove={(key) => changeFilter(key, null)} />
        </View>
      ) : null}

      <FilterSheet
        open={sheetOpen}
        groups={groups}
        values={filters}
        onChange={changeFilter}
        onReset={resetFilters}
        onClose={() => setSheetOpen(false)}
      />

      {initialLoading ? (
        <BrowseSkeleton />
      ) : (
        // Fade the stale rows while a new query or filter revalidates (they swap in place when
        // the fresh page lands); the search field and filters above stay interactive.
        // flex in style, not className: on web the className never reached Reanimated's View, so
        // the list grew to its content, never scrolled, and paged in the whole catalogue.
        <Animated.View style={[{ flex: 1 }, fade]}>
          <FlatList
            key={grid.key}
            numColumns={grid.numColumns}
            columnWrapperStyle={grid.columnWrapperStyle}
            style={grid.wide ? scrollBleed : undefined}
            data={shown}
            keyExtractor={(e) => String(e.id)}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 8 + pillInset }}
            ItemSeparatorComponent={grid.wide ? undefined : RowSeparator}
            renderItem={renderRow}
            ListHeaderComponent={!mineOn && my.failed ? (
              <View className="pb-2"><MyExercisesRetry onRetry={my.reload} /></View>
            ) : hasMyGroup ? (
              <View className="pb-2">
                <ExerciseGroupHeading>{t('exercises.custom.yours')}</ExerciseGroupHeading>
                {wide ? (
                  <View style={[{ flexDirection: 'row', flexWrap: 'wrap' }, grid.columnWrapperStyle]}>
                    {myShown.map((e) => <View key={e.id} style={cellStyle}><BrowseRow exercise={e} /></View>)}
                  </View>
                ) : myShown.map((e, i) => (
                  <View key={e.id}>
                    {i > 0 ? <RowSeparator /> : null}
                    <BrowseRow exercise={e} />
                  </View>
                ))}
                {myGroup.length >= MY_GROUP_FETCH ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => changeFilter('show', 'mine')}
                    className={`min-h-[44px] flex-row items-center justify-between py-2 ${PRESS.row} ${interactive('hover:bg-surface-muted/60', { inset: true })}`}
                  >
                    <AppText variant="bodySemibold" style={{ color: accent }}>{t('exercises.custom.seeAllMine')}</AppText>
                    <ChevronRight size={16} color={accent} />
                  </Pressable>
                ) : null}
                {/* Only over catalog rows: a search that matches only yours would leave it heading nothing. */}
                {shown.length > 0 ? <ExerciseGroupHeading>{t('exercises.custom.catalog')}</ExerciseGroupHeading> : null}
              </View>
            ) : undefined}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            ListEmptyComponent={
              // "No exercises found" is only true if we heard back; on a failed fetch it would
              // read as an empty catalogue rather than a connection that dropped.
              listError ? (
                <ErrorState title={t('exercises.picker.loadFailed')} message={listError} onRetry={retryList} />
              ) : hasMyGroup ? <View /> : mineOn ? (
                <EmptyState
                  compact
                  title={filtered ? t('exercises.custom.mineNoMatchTitle') : t('exercises.custom.mineEmptyTitle')}
                  subtitle={filtered ? undefined : t('exercises.custom.mineEmptyBody')}
                  action={count > 0
                    ? <Button variant="secondary" title={t('filters.reset')} onPress={resetFilters} />
                    : undefined}
                />
              ) : exerciseCatalogEmpty(filtered, { items: exercises, hasMore, error: listError }) ? (
                <EmptyState
                  compact
                  title={t('exercises.picker.catalogEmpty.title')}
                  subtitle={t('exercises.picker.catalogEmpty.body')}
                  action={
                    <Button
                      variant="secondary"
                      title={loading ? t('common.retrying') : t('common.tryAgain')}
                      onPress={() => { void reload() }}
                      loading={loading}
                    />
                  }
                />
              ) : (
                <EmptyState
                  compact
                  title={filtered ? t('exercises.browse.noMatchTitle') : t('exercises.picker.empty')}
                  subtitle={filtered
                    ? (count > 0 ? t('exercises.browse.noMatchBody') : t('common.tryDifferentSearch'))
                    : undefined}
                  action={count > 0
                    ? <Button variant="secondary" title={t('filters.reset')} onPress={resetFilters} />
                    : undefined}
                />
              )
            }
            ListFooterComponent={
              listError && shown.length > 0 ? (
                <ErrorState title={t('exercises.picker.loadMoreFailed')} message={listError} onRetry={retryList} />
              ) : hasMore && shown.length > 0 ? (
                <View className="flex-row items-center justify-center gap-2 py-4">
                  <ActivityIndicator color={accent} accessibilityLabel={Platform.OS === 'web' ? t('common.loadingMore') : undefined} />
                  <AppText variant="caption" color="muted">{t('common.loadingMore')}</AppText>
                </View>
              ) : undefined
            }
          />
        </Animated.View>
      )}
    </>
  )

  return (
    <SafeAreaView className="flex-1 bg-surface-base" edges={['top']}>
      {grid.wide ? <View className="mx-auto w-full max-w-6xl flex-1">{content}</View> : content}
    </SafeAreaView>
  )
}
