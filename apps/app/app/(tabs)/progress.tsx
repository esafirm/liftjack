import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Platform, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import {
  displayWeight, entryDay, formatDay, formatNumber, trackingTypeOf, uiMessage, useTranslation, weightShort,
  type ProgressLift, type TrainingProgress, type UiMessage, type WeightLog,
} from '@lyftr/shared'
import { AppText, Button, ErrorState, Menu, Screen, scrollBleed, Skeleton, Toast } from '../../src/components/ui'
import { ChevronDown, CloudOff } from '../../src/components/ui/icons'
import { PlainRow } from '../../src/components/ui/PlainRow'
import { QuickWeighInSheet } from '../../src/components/dashboard/QuickWeighInSheet'
import { LineChart } from '../../src/components/progress/LineChart'
import { WeekBars } from '../../src/components/progress/WeekBars'
import { bucketSets, heatColors } from '../../src/components/workouts/BodyHeatMap'
import { MuscleFigures } from '../../src/components/workouts/MuscleFigures'
import { useBigSize } from '../../src/components/workouts/gym/BigEffort'
import { effortLine, effortParts } from '../../src/components/workouts/gym/effort'
import { useSessionPillInset } from '../../src/components/workouts/SessionPill'
import { client, useSettingsStore } from '../../src/lib/lyftr'
import { useSections } from '../../src/lib/sections'
import { useBreakpoint } from '../../src/lib/useBreakpoint'
import { useTheme } from '../../src/theme/useTheme'
import { muscleChipLabel } from '../../src/utils/exerciseUtils'

const WEEKS = 12
const TABULAR = { fontVariant: ['tabular-nums' as const] }

function Big({ value, unit, caption }: { value: string; unit?: string; caption: string }) {
  const size = useBigSize()(value, 92)
  return (
    <View>
      <View className="flex-row items-baseline">
        <Text className="font-sans-semibold text-tx-primary" style={[{ fontSize: size, lineHeight: size * 1.04, letterSpacing: size * -0.05, marginLeft: size * -0.04 }, TABULAR]}>{value}</Text>
        {unit ? <Text className="ml-3 font-sans-semibold text-tx-primary" style={{ fontSize: size * 0.32 }}>{unit}</Text> : null}
      </View>
      <AppText color="muted" className="mt-1 text-lg">{caption}</AppText>
    </View>
  )
}

function Section({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <View className="gap-5">
      <View>
        <AppText variant="title" headingLevel={2} className="text-[26px]">{title}</AppText>
        {body ? <AppText color="muted" className="text-lg">{body}</AppText> : null}
      </View>
      {children}
    </View>
  )
}

// One lift: how strong it is now and how far it has come. Its name changes to another one.
function Lift({ lifts, unit, minHeight }: { lifts: ProgressLift[]; unit: string; minHeight?: number }) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const [picked, setPicked] = useState<number | null>(null)
  const lift = lifts.find((l) => l.exercise_id === picked) ?? lifts[0]
  const wUnit = weightShort(unit)
  const show = (lbs: number) => formatNumber(displayWeight(lbs, unit), { decimals: 0 })
  const { series } = lift
  const last = series.at(-1)
  const change = last ? Math.round(displayWeight(last.e1rm, unit) - displayWeight(series[0].e1rm, unit)) : 0
  const month = series[0] ? formatDay(series[0].week, 'monthLong') : ''
  const told = series.length < 2 ? undefined
    : change === 0 ? t('progress.same', { month })
      : t(change > 0 ? 'progress.up' : 'progress.down', { amount: Math.abs(change), unit: wUnit, month })
  const best = effortParts(trackingTypeOf(lift), { weight: displayWeight(lift.best.weight, unit), reps: lift.best.reps, duration: 0, distance: 0 }, wUnit, t)
  return (
    <View style={{ minHeight }} className="justify-between gap-8">
      <View>
        <Menu
          label={t('progress.chooseLift', { name: lift.name })}
          items={lifts.map((l) => ({ label: l.name, onSelect: () => setPicked(l.exercise_id) }))}
          align="start"
          className="min-h-11 flex-row items-center gap-2 self-start"
        >
          <AppText variant="title" headingLevel={2} className="min-w-0 flex-shrink text-[26px]">{lift.name}</AppText>
          {lifts.length > 1 ? <ChevronDown size={20} color={colors.txMuted} /> : null}
        </Menu>
        {told ? <AppText color="muted" className="text-lg">{told}</AppText> : null}
      </View>
      {series.length > 1 ? (
        <LineChart
          key={lift.exercise_id}
          values={series.map((p) => displayWeight(p.e1rm, unit))}
          label={`${lift.name}, ${told}`}
          describe={(i) => [`${show(series[i].e1rm)} ${wUnit}`, formatDay(series[i].week, 'monthDay')]}
        />
      ) : null}
      {last
        ? <Big value={show(last.e1rm)} unit={wUnit} caption={t('progress.estMax')} />
        : <Big value={best[0].value} unit={best.length > 1 ? effortLine(best).slice(best[0].value.length).trim() : best[0].unit} caption={t('progress.bestSet')} />}
    </View>
  )
}

export default function Progress() {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const { lg } = useBreakpoint()
  const wide = Platform.OS === 'web' && lg
  const sections = useSections()
  const unit = useSettingsStore((s) => s.settings.weight_unit)
  const wUnit = weightShort(unit)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  // The store starts in pounds: nothing is shown in them while the account may say kilos.
  const unitKnown = useSettingsStore((s) => s.loaded)
  const pillInset = useSessionPillInset()
  const [read, setData] = useState<TrainingProgress | null>(null)
  const data = unitKnown ? read : null
  // null: not read, or the read failed, which is not the same as no weigh-ins.
  const [weights, setWeights] = useState<WeightLog[] | null>(null)
  const [error, setError] = useState<UiMessage | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [weighing, setWeighing] = useState(false)
  const [queued, setQueued] = useState(false)
  // The window until the real height is known, so the first section does not jump to its size.
  const { height } = useWindowDimensions()
  const [pane, setPane] = useState(height)

  const load = useCallback(async () => {
    const [p, w] = await Promise.all([
      client.statsAPI.progress(WEEKS),
      client.weightAPI.list({ limit: 30 }).then((l) => (Array.isArray(l) ? l : null)).catch(() => null),
    ])
    if (!Array.isArray(p?.weeks)) throw new Error('unreadable')
    setData(p)
    setWeights((was) => w ?? was)
    setError(null)
  }, [])
  useEffect(() => { fetchSettings() }, [fetchSettings])
  // Once there is something to show, a failed read keeps it.
  const shown = useRef(false)
  shown.current = read !== null
  const refresh = useCallback(() => load().catch((err) => { if (!shown.current) setError({ key: 'errors.unknown', cause: err }) }), [load])
  useFocusEffect(useCallback(() => { refresh() }, [refresh]))

  const heat = useMemo(() => bucketSets(data?.muscles ?? []), [data])
  const inks = useMemo(() => heatColors(isDark), [isDark])

  if (error) {
    return (
      <Screen>
        <ErrorState size="page" title={t('progress.loadFailed')} message={uiMessage(error)} onRetry={refresh} />
      </Screen>
    )
  }

  const gap = wide ? 'gap-16' : 'gap-20'
  const first = wide ? undefined : Math.max(0, pane - 72 - pillInset)

  const lift = !data ? (
    <View accessibilityLabel={t('common.loading')} style={{ minHeight: first }} className="justify-between gap-8">
      <Skeleton width={180} height={30} />
      <Skeleton height={150} radius={12} />
      <Skeleton width={200} height={92} radius={12} />
    </View>
  ) : data.lifts.length > 0 ? <Lift lifts={data.lifts} unit={unit} minHeight={first} /> : (
    <View style={{ minHeight: first ? first / 2 : undefined }} className="justify-center">
      <AppText variant="title" headingLevel={2} className="text-[26px]">{t('progress.empty')}</AppText>
      <AppText color="muted" className="mt-2 text-lg">{t('progress.emptyBody')}</AppText>
    </View>
  )

  const muscles = data ? (
    <Section title={t('progress.muscles')} body={t(data.muscles.length ? 'progress.musclesRange' : 'progress.musclesNone')}>
      <MuscleFigures data={heat} height={300} colors={inks} />
      <View className="flex-row flex-wrap justify-between gap-y-1">
        {data.muscles.map((m) => (
          <View key={m.muscle} className="min-h-9 w-[46%] flex-row items-center justify-between gap-2">
            <AppText className="min-w-0 flex-1 text-lg" numberOfLines={1}>{muscleChipLabel(m.muscle)}</AppText>
            <AppText variant="bodySemibold" className="text-lg" style={TABULAR}>{m.sets}</AppText>
          </View>
        ))}
      </View>
    </Section>
  ) : null

  const weeks = data && data.sessions > 0 ? (
    <Section title={t('progress.workouts')} body={t('progress.workoutsRange', { count: data.weeks.length })}>
      <WeekBars
        counts={data.weeks.map((w) => w.sessions)}
        label={t('progress.workouts')}
        describe={(i) => [t('progress.weekLabel', { date: formatDay(data.weeks[i].start, 'monthDay'), count: data.weeks[i].sessions })]}
      />
    </Section>
  ) : null

  const latest = weights?.[0]
  const oldestFirst = [...(weights ?? [])].reverse()
  const body = data && sections.weight && weights ? (
    <Section title={t('progress.weight')}>
      {oldestFirst.length > 1 ? (
        <LineChart
          height={110}
          values={oldestFirst.map((w) => displayWeight(w.weight, unit))}
          label={t('progress.weight')}
          describe={(i) => [`${formatNumber(displayWeight(oldestFirst[i].weight, unit))} ${wUnit}`, formatDay(entryDay(oldestFirst[i]), 'monthDay')]}
        />
      ) : null}
      {latest ? <Big value={formatNumber(displayWeight(latest.weight, unit))} unit={wUnit} caption={formatDay(entryDay(latest), 'monthDay')} /> : null}
      <View>
        <Button variant="secondary" title={t('progress.logWeight')} onPress={() => setWeighing(true)} />
        {latest ? <PlainRow label={t('progress.weightAll')} href="/weight" /> : null}
      </View>
    </Section>
  ) : null

  return (
    <Screen maxWidth="wide" className="px-7">
      <ScrollView
        style={scrollBleed}
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setPane(e.nativeEvent.layout.height)}
        contentContainerStyle={{ paddingTop: wide ? 40 : 16, paddingBottom: 40 + pillInset }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refresh(); setRefreshing(false) }} tintColor={colors.txPrimary} colors={[colors.txPrimary]} />}
      >
        <AppText headingLevel={1} className="sr-only">{t('nav.progress')}</AppText>
        {wide ? (
          <View className="flex-row gap-20">
            <View className={`flex-1 ${gap}`}>{lift}{weeks}</View>
            <View className={`flex-1 ${gap}`}>{muscles}{body}</View>
          </View>
        ) : <View className={gap}>{lift}{muscles}{weeks}{body}</View>}
      </ScrollView>
      <QuickWeighInSheet
        open={weighing}
        lastValue={latest ? displayWeight(latest.weight, unit) : null}
        lastLog={latest ?? null}
        onClose={() => setWeighing(false)}
        onQueued={() => setQueued(true)}
        onSuccess={() => { refresh() }}
      />
      {queued ? <Toast variant="default" icon={CloudOff} title={t('outbox.queuedTitle')} description={t('outbox.queuedDescription')} onDismiss={() => setQueued(false)} /> : null}
    </Screen>
  )
}
