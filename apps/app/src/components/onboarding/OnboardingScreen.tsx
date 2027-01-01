import { useEffect, useMemo, useRef, useState } from 'react'
import { View, type ScrollViewInstance } from 'react-native'
import { Redirect, router, usePreventRemove } from 'expo-router'
import {
  activeSessionExercisesForDay, nextStartableDay, sessionNameForDay, STARTER_DAYS, STARTER_DEFAULTS, STARTER_EQUIPMENT,
  STARTER_EXPERIENCES, STARTER_GOALS, starterProgram, starterProgramBody, starterSlugs, uiMessage, useAsyncAction, useTranslation,
  type Exercise, type Program, type StarterAnswers, type UiMessage, type UserSettings,
} from '@liftjack/shared'
import { AppText, Button, Card, ErrorState, FormPage, IconTileGroup, Label, Loading, SegmentedControl, type TileOption } from '../ui'
import { BicepsFlexed, Dumbbell, HeartPulse, House, Medal, PersonStanding, Star, Trophy, Weight } from '../ui/icons'
import { client, useSettingsStore, useWorkoutSession } from '../../lib/liftjack'
import { haptic } from '../../lib/haptics'
import { deviceWeightUnit } from '../../lib/onboarding'
import { PlanDays } from './PlanDays'
import { useStarterWords } from './words'

const QUESTIONS = ['goal', 'experience', 'days', 'equipment'] as const
type Question = (typeof QUESTIONS)[number]

const ICONS = {
  strength: Trophy, muscle: BicepsFlexed, general: HeartPulse,
  new: Star, some: Dumbbell, experienced: Medal,
  gym: House, dumbbells: Weight, body: PersonStanding,
} as const

const UNITS = [{ value: 'kg', label: 'kg' }, { value: 'lbs', label: 'lbs' }] as const

// Four questions, then a program made from the answers. The answers stay in this component: all
// the server hears is the weight unit, that onboarding is over, and the program if it was taken.
export function OnboardingScreen() {
  const { t } = useTranslation()
  const words = useStarterWords()
  const settings = useSettingsStore((s) => s.settings)
  const loaded = useSettingsStore((s) => s.loaded)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const updateSettings = useSettingsStore((s) => s.update)
  useEffect(() => { void fetchSettings() }, [fetchSettings])

  // Decided once, when the settings are first known: finishing sets the date while this is open.
  const allowed = useRef<boolean | null>(null)
  if (allowed.current === null && loaded) allowed.current = settings.onboarded_at === null

  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Partial<StarterAnswers>>({})
  const [unit, setUnit] = useState<UserSettings['weight_unit']>(deviceWeightUnit)
  const question: Question | undefined = QUESTIONS[step]

  const scrollRef = useRef<ScrollViewInstance>(null)
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }) }, [step])

  const plan = useMemo(() => starterProgram({ ...STARTER_DEFAULTS, ...answers }), [answers])
  const { exercises, error: loadError, retry } = useStarterExercises(question ? null : plan)
  const body = useMemo(
    () => (exercises ? starterProgramBody(plan, exercises, { name: words.program(plan), day: words.day, note: words.note }) : null),
    [exercises, plan, words],
  )

  const [program, setProgram] = useState<Program | null>(null)
  const settle = () => updateSettings({ weight_unit: unit, onboarded: true })
  const accept = useAsyncAction(async () => {
    if (!body) return
    await settle()
    setProgram(await client.programAPI.create(body))
    haptic.success()
  }, t('onboarding.plan.createFailed'))

  // Every way back (the arrow, the system's, a browser's) goes one question back, and from the
  // first one out.
  const [leaving, setLeaving] = useState(false)
  const release = usePreventRemove(!leaving && !program && !!allowed.current, () => back())
  const close = () => {
    setLeaving(true)
    release()
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }
  const skipAll = () => {
    // Nobody waits here for a write. One that fails only means being asked again next time.
    settle().catch(() => {})
    close()
  }
  const back = () => {
    if (accept.busy) return
    accept.reset()
    if (step > 0) setStep(step - 1)
    else skipAll()
  }

  const startFirst = () => {
    const due = program && nextStartableDay([program])
    if (!due) { close(); return }
    haptic.commit()
    useWorkoutSession.getState().startSession(sessionNameForDay(due.program, due.day), activeSessionExercisesForDay(due.day), due.program.id, due.day.id)
    router.dismissTo('/workouts/active')
  }

  if (allowed.current === null) return <Loading />
  if (!allowed.current) return <Redirect href="/" />

  if (program) {
    return (
      <FormPage
        title={t('onboarding.ready.title')}
        subtitle={<AppText variant="caption" color="muted" accessibilityLiveRegion="polite">{t('onboarding.ready.hint')}</AppText>}
        onBack={close}
        primary={{ label: t('onboarding.ready.start'), onPress: startFirst }}
        secondary={{ label: t('onboarding.ready.later'), onPress: close }}
      >
        <AppText variant="heading" headingLevel={2}>{program.name}</AppText>
        <PlanDays days={plan} exercises={exercises ?? []} />
      </FormPage>
    )
  }

  if (!question) {
    return (
      <FormPage
        title={t('onboarding.plan.title')}
        subtitle={<AppText variant="caption" color="muted" accessibilityLiveRegion="polite">{t('onboarding.plan.hint')}</AppText>}
        scrollRef={scrollRef}
        onBack={back}
        primary={{ label: t('onboarding.plan.use'), busyLabel: t('onboarding.plan.using'), onPress: () => { void accept.run() }, busy: accept.busy, disabled: !body }}
        secondary={{ label: t('onboarding.plan.empty'), onPress: skipAll }}
        error={accept.error}
      >
        {loadError ? (
          <Card><ErrorState title={t('onboarding.plan.loadFailed')} message={uiMessage(loadError)} onRetry={retry} /></Card>
        ) : !exercises ? (
          <View className="items-center gap-3 py-16" accessibilityLiveRegion="polite">
            <AppText variant="body" color="muted">{t('onboarding.plan.loading')}</AppText>
          </View>
        ) : !body ? (
          <Card><ErrorState title={t('onboarding.plan.loadFailed')} message={t('onboarding.plan.unavailable')} onRetry={retry} /></Card>
        ) : (
          <>
            <AppText variant="heading" headingLevel={2}>{words.program(plan)}</AppText>
            <PlanDays days={plan} exercises={exercises} />
          </>
        )}
      </FormPage>
    )
  }

  const chosen = answers[question]
  const options: TileOption<string>[] = question === 'days'
    ? STARTER_DAYS.map((n) => ({ value: String(n), label: String(n) }))
    : question === 'goal' ? STARTER_GOALS.map((v) => ({ value: v, label: t(`onboarding.goal.options.${v}`), icon: ICONS[v] }))
      : question === 'experience' ? STARTER_EXPERIENCES.map((v) => ({ value: v, label: t(`onboarding.experience.options.${v}`), icon: ICONS[v] }))
        : STARTER_EQUIPMENT.map((v) => ({ value: v, label: t(`onboarding.equipment.options.${v}`), icon: ICONS[v] }))
  const choose = (value: string) => {
    haptic.select()
    setAnswers((a) => ({ ...a, [question]: question === 'days' ? Number(value) : value }))
  }
  const skip = () => {
    setAnswers(({ [question]: _dropped, ...rest }) => rest)
    setStep(step + 1)
  }

  return (
    <FormPage
      title={t(`onboarding.${question}.title`)}
      subtitle={(
        <AppText variant="caption" color="muted" accessibilityLiveRegion="polite">
          {t('onboarding.step', { step: step + 1, total: QUESTIONS.length })}
        </AppText>
      )}
      scrollRef={scrollRef}
      onBack={back}
      primary={{ label: t('onboarding.next'), onPress: () => setStep(step + 1), disabled: chosen === undefined }}
      secondary={{ label: t('onboarding.skip'), onPress: skip }}
    >
      <AppText variant="body" color="secondary">{t(`onboarding.${question}.hint`)}</AppText>
      <IconTileGroup
        key={question}
        layout="tile"
        columns={options.length}
        label={t(`onboarding.${question}.title`)}
        options={options}
        value={chosen === undefined ? null : String(chosen)}
        onChange={choose}
      />
      {step === 0 ? (
        <>
          <View className="mt-4 gap-2">
            <Label>{t('onboarding.units')}</Label>
            <SegmentedControl options={UNITS} value={unit} onChange={setUnit} />
          </View>
          <Button variant="ghost" title={t('onboarding.skipAll')} onPress={skipAll} />
        </>
      ) : null}
    </FormPage>
  )
}

// The catalog rows of a plan, asked for once per set of exercises. `plan` is null until it is shown.
function useStarterExercises(plan: ReturnType<typeof starterProgram> | null) {
  const wanted = plan ? starterSlugs(plan).join(',') : ''
  const [found, setFound] = useState<{ wanted: string; exercises: Exercise[] } | null>(null)
  const [error, setError] = useState<UiMessage | null>(null)
  const [tries, setTries] = useState(0)
  const have = found?.wanted === wanted
  useEffect(() => {
    if (!wanted || have) return
    let live = true
    setError(null)
    client.exerciseAPI.bySlugs(wanted.split(','))
      .then((rows) => { if (live) setFound({ wanted, exercises: rows ?? [] }) })
      .catch((err) => { if (live) setError({ key: 'errors.unknown', cause: err }) })
    return () => { live = false }
  }, [wanted, have, tries])
  return {
    exercises: have ? found.exercises : null,
    error: have ? null : error,
    retry: () => { setFound(null); setTries((n) => n + 1) },
  }
}
