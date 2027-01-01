import { useEffect, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { ExerciseImage } from './ExerciseImage'
import { AccessibilityInfo, Keyboard, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type PressableInstance, type ScrollViewInstance } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { haptic } from '../../lib/haptics'
import { router, usePathname } from 'expo-router'
import {
  ArrowDown, ArrowRight, ArrowUpDown, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Dumbbell, Ellipsis, Flag, Layers,
  LayoutList, Link2, List, Play, Plus, Repeat, Timer, TimerOff, Trash2, Unlink2,
} from '../ui/icons'
import {
  useAsyncAction, displayToLbs, exerciseDone, sessionProgress, setOrdinals, setProgress as progressOf, type ActiveSessionExercise, displayWeight, exerciseFractions, occurrenceKeys, weightShort, useTranslation, type Exercise,
  formatSet, isSetEmpty, setInputs, trackingTypeOf, type ActiveSessionSet,
  exerciseSteps, formatDuration, currentRound, groupColorIndex, pairWith, remapIndex, restLabel, roundRecap, roundRest, totalRounds,
} from '@lyftr/shared'
import { SHEET_ANIM_MS } from '../ui/Sheet'
import { AppText, CollapsibleChips, ConfirmSheet, Menu, KeyboardDoneAccessory, KEYBOARD_DONE_ID, type MenuItem } from '../ui'
import { HeroButton } from '../ui/HeroButton'
import { ClipCredit } from './ClipCredit'
import { ExerciseClip } from './ExerciseClip'
import { MuscleFigures, worked } from './MuscleFigures'
import { BigEffort } from './gym/BigEffort'
import { RestPanel } from './gym/RestPanel'
import { effortLine, effortParts } from './gym/effort'
import { SetFields } from './SetFields'
import { SetOptionsSheet, setOptionsSummary, setOrdinalInline, setOrdinalLabel } from './SetOptionsSheet'
import { RestPicker } from './RestPicker'
import { ExercisePicker } from './ExercisePicker'
import { GymExercisesSheet, type ExercisesSheetMode } from './GymExercisesSheet'
import { ElapsedClock } from './GymProgress'
import { RestTimerBanner } from './RestTimerBanner'
import { FirstWorkoutHint } from './FirstWorkoutHint'
import { LastTimeLine } from './LastTimeLine'
import { useLastTime } from '../../hooks/useLastTime'
import { applyRestOnToggle } from '../../lib/restOnSetToggle'
import { GymFrame } from './GymFrame'
import { WEB_BUTTON, interactive } from '../ui/interaction'
import { swallowEscapeKeyup } from '../ui/overlay'
import { client, useSettingsStore, useWorkoutSession } from '../../lib/lyftr'
import { finishConfirmCopy } from '../../lib/finishConfirm'
import { finishWorkout } from '../../lib/finishWorkout'
import { sessionFinishLine } from './finishSummaryLine'
import { newSessionExercise } from '../../lib/sessionExercise'
import { useWorkoutOutcome } from '../../lib/workoutOutcome'
import { useTheme } from '../../theme/useTheme'
import { groupOf, lastTimeBySet, nextIncompleteSet, nextSupersetTarget, numericRange } from '@lyftr/shared'
import { muscleChipLabel, muscleLabel } from '../../utils/exerciseUtils'
import { MuscleBadge } from './MuscleBadge'
import { SupersetMarker } from './SupersetMarker'
import { ExerciseThumb, SupersetSheet, useGroupColors } from './superset'

const supersetInfo = (rows: { superset_group?: number | null }[], i: number) => {
  const g = groupOf(rows, i)
  return g ? { letter: g.letter, position: i - g.start + 1, total: g.end - g.start + 1 } : undefined
}

const web = Platform.OS === 'web'

// "Quads, glutes, hamstrings": the main muscle first.
const musclesLine = (e: Exercise) => {
  const line = [...new Set([e.muscle_group, ...(e.secondary_muscles ?? [])])].map(muscleLabel).join(', ')
  return line.charAt(0).toLocaleUpperCase() + line.slice(1)
}
const musclesSentence = (t: TFunction, e: Exercise) => {
  const primary = muscleChipLabel(e.muscle_group)
  const secondary = (e.secondary_muscles ?? []).filter((m) => m !== e.muscle_group).map(muscleChipLabel).join(', ')
  return secondary ? t('exercises.detail.musclesWorkedLabel', { primary, secondary }) : t('exercises.detail.musclesWorkedLabelOne', { primary })
}

// The exercise gym mode opens on: the first one with a set still to do, else the first.
export const firstOpenExercise = (rows: { sets: { completed?: boolean }[] }[]) => {
  const i = rows.findIndex((r) => !exerciseDone(r.sets))
  return i < 0 ? 0 : i
}

// react-native-web never fires onEndEditing, so on web the note saves on blur (Enter blurs a
// single-line field). Escape puts back what was saved, as the Vite page did, and is kept from
// the dialog, which would otherwise minimize on the same key.
const webNotes = (exIdx: number, notes: string, onSave: (i: number, v: string) => void) => ({
  onBlur: (e: { nativeEvent: { text: string } }) => onSave(exIdx, e.nativeEvent.text),
  onKeyPress: (e: { nativeEvent: { key: string }; target: unknown }) => {
    if (e.nativeEvent.key !== 'Escape') return
    swallowEscapeKeyup()
    const input = e.target as { value: string; blur: () => void }
    input.value = notes
    input.blur()
  },
}) as object

// Port of web/pages/GymModeWorkout.tsx — full-screen 3-phase FSM overlay
// (overview → exercise-info → exercise). Mounted at the ROOT layout when a session
// exists, the layout pref is 'gym', and gymOpen is true (mirrors web's Layout).
function ExerciseNotes({ exIdx, notes, onSave }: { exIdx: number; notes: string; onSave: (i: number, v: string) => void }) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  return (
    <TextInput
      defaultValue={notes}
      onEndEditing={(e) => onSave(exIdx, e.nativeEvent.text)}
      {...(web ? webNotes(exIdx, notes, onSave) : {})}
      placeholder={t('workouts.active.notes.placeholderMobile')}
      placeholderTextColor={colors.txMuted}
      className="min-h-12 font-sans text-base text-tx-primary"
    />
  )
}

const exerciseTag = (rows: { superset_group?: number | null }[], i: number) => {
  const g = groupOf(rows, i)
  return g ? `${g.letter}${i - g.start + 1}` : undefined
}

// Weight is shown only when there is one: a bodyweight set reads as its reps.
// A set of a rep-based exercise reads as before; any other type reads from what it holds.
function useEffort(unit: string) {
  const { t } = useTranslation()
  return (weightLbs: number, reps: number, ex?: ActiveSessionExercise, set?: ActiveSessionSet) => {
    if (ex && set && !setInputs(trackingTypeOf(ex.exercise)).reps) {
      return formatSet({ weight: set.actual_weight || set.target_weight, duration: set.duration, distance: set.distance }, { unit, t })
    }
    return weightLbs > 0
      ? t('gym.superset.effort', { weight: `${displayWeight(weightLbs, unit)} ${unit}`, reps })
      : t('common.count.reps', { count: reps })
  }
}

function NextToast({ text }: { text: string }) {
  const { colors } = useTheme()
  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 16, right: 16, bottom: 148, alignItems: 'center' }}>
      <View testID="gym-superset-toast" className="max-w-full flex-row items-center gap-2 rounded-full border border-surface-border bg-surface-raised px-4 py-2.5 shadow-lg">
        <ArrowRight size={16} color={colors.txSecondary} />
        <AppText variant="bodySemibold" numberOfLines={1} className="flex-shrink">{text}</AppText>
      </View>
    </View>
  )
}

// What replaces the set body while the rest after a superset round runs: the round's result and
// the step that follows. The countdown and its chip are the docked RestTimerBanner's.
function RoundComplete({ rows, restExIdx, restSetIdx, wUnit }: { rows: ActiveSessionExercise[]; restExIdx: number; restSetIdx: number; wUnit: string }) {
  const { t } = useTranslation()
  const { colors, brand } = useTheme()
  const effortText = useEffort(wUnit)
  const g = groupOf(rows, restExIdx)
  const c = useGroupColors(groupColorIndex(rows, restExIdx))
  if (!g) return null
  const recap = roundRecap(
    rows.map((r) => ({ sets: (r.sets ?? []).map((s) => ({ completed: s.completed, weight: s.actual_weight, reps: s.actual_reps })) })),
    g, restSetIdx,
  )
  const target = nextSupersetTarget(rows, restExIdx, restSetIdx)
  const final = target ? target.setIdx === totalRounds(rows, g.start, g.end) - 1 : false
  const after = target ? nextSupersetTarget(rows, target.exIdx, target.setIdx) : null
  const targetSet = target ? rows[target.exIdx]?.sets[target.setIdx] : undefined
  const w = targetSet ? targetSet.actual_weight || targetSet.target_weight || 0 : 0
  const r = targetSet ? targetSet.actual_reps || targetSet.target_reps || 0 : 0
  const effort = targetSet && (w > 0 || r > 0 || targetSet.duration || targetSet.distance) ? effortText(w, r, rows[target!.exIdx], targetSet) : ''
  const thenName = after && target && after.exIdx !== target.exIdx ? rows[after.exIdx].exercise.name : ''
  return (
    <View testID="gym-round-complete" className="w-full gap-4">
      <View role="group" accessibilityLabel={t('gym.superset.thisRound')} className="gap-2.5 rounded-2xl border border-surface-border bg-surface-raised px-4 py-3">
        <AppText variant="label" color="muted">{t('gym.superset.roundDone', { n: restSetIdx + 1, total: totalRounds(rows, g.start, g.end) })}</AppText>
        {recap.map((e) => (
          <View key={e.exIdx} className="min-h-7 flex-row items-center gap-2.5">
            <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: e.completed ? brand.success : colors.muted }}>
              {e.completed ? <Check size={14} color={colors.txInverse} strokeWidth={3} /> : null}
            </View>
            <AppText variant="bodySemibold" numberOfLines={1} className="min-w-0 flex-1">{rows[e.exIdx].exercise.name}</AppText>
            <AppText variant="bodySemibold" style={{ fontVariant: ['tabular-nums'] }}>{effortText(e.weight ?? 0, e.reps ?? 0, rows[e.exIdx], rows[e.exIdx].sets[restSetIdx])}</AppText>
          </View>
        ))}
      </View>
      {target ? (
        <View role="group" accessibilityLabel={t(final ? 'gym.superset.upNextFinal' : 'gym.superset.upNext')} className="flex-row items-center gap-3 rounded-2xl px-4 py-3" style={{ backgroundColor: c.tint, borderWidth: 1.5, borderColor: c.border }}>
          <ExerciseThumb url={rows[target.exIdx].exercise.image_url} muscles={rows[target.exIdx].exercise} photo={{ exerciseId: rows[target.exIdx].exercise_id, photoId: rows[target.exIdx].exercise.photo_id }} tag={exerciseTag(rows, target.exIdx)} colorIndex={groupColorIndex(rows, restExIdx)} />
          <View className="min-w-0 flex-1">
            <AppText variant="label" style={{ color: c.ink }}>{t(final ? 'gym.superset.upNextFinal' : 'gym.superset.upNext')}</AppText>
            <AppText variant="bodySemibold" numberOfLines={1}>{t('gym.superset.upNextTitle', { name: rows[target.exIdx].exercise.name, set: setOrdinalInline(t, setOrdinals(rows[target.exIdx].sets)[target.setIdx]) })}</AppText>
            {effort || thenName ? (
              <AppText variant="caption" color="secondary">
                {thenName ? t('gym.superset.upNextThen', { detail: effort, name: thenName }) : effort}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  )
}

export function GymModeWorkout() {
  // Also re-renders on a language switch for the labels read from the catalog.
  const { t } = useTranslation()
  const session = useWorkoutSession((s) => s.session)
  const minimizeGym = useWorkoutSession((s) => s.minimizeGym)
  const phase = useWorkoutSession((s) => s.gymPhase)
  const activeIdx = useWorkoutSession((s) => s.gymExIdx)
  const activeSetIdx = useWorkoutSession((s) => s.gymSetIdx)
  const setGymState = useWorkoutSession((s) => s.setGymState)
  const updateSet = useWorkoutSession((s) => s.updateSet)
  const startSetTimer = useWorkoutSession((s) => s.startSetTimer)
  const stopSetTimer = useWorkoutSession((s) => s.stopSetTimer)
  const addSet = useWorkoutSession((s) => s.addSet)
  const removeSet = useWorkoutSession((s) => s.removeSet)
  const setWarmup = useWorkoutSession((s) => s.setWarmup)
  const setRpe = useWorkoutSession((s) => s.setRpe)
  const removeExercise = useWorkoutSession((s) => s.removeExercise)
  const addExercise = useWorkoutSession((s) => s.addExercise)
  const moveExercise = useWorkoutSession((s) => s.moveExercise)
  const unlinkFromNext = useWorkoutSession((s) => s.unlinkFromNext)
  const updateExerciseNotes = useWorkoutSession((s) => s.updateExerciseNotes)
  const cancelSession = useWorkoutSession((s) => s.cancelSession)
  const setOutcome = useWorkoutOutcome((s) => s.setOutcome)
  const restExIdx = useWorkoutSession((s) => s.restExIdx)
  const restSetIdx = useWorkoutSession((s) => s.restSetIdx)
  // Subscribe to the DERIVED boolean, not the raw rest stamps. Pause/resume/adjust flip
  // restEndsAt ↔ restPausedRemainingMs but keep "a rest sheet is showing" true the whole
  // time — selecting the boolean means those transitions don't re-render this whole
  // overlay (which would re-run the muscle diagram and flash). Only start (false→true)
  // and skip/clear (true→false) re-render, which is correct.
  const restShown = useWorkoutSession((s) => s.restEndsAt != null || s.restPausedRemainingMs != null)
  const setExerciseRest = useWorkoutSession((s) => s.setExerciseRest)

  const settings = useSettingsStore((s) => s.settings)
  const wUnit = weightShort(settings.weight_unit)
  const { colors, accent } = useTheme()
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const lastTime = useLastTime()
  // The set whose sheet is open.
  const [editing, setEditing] = useState<number | null>(null)
  // Sets a person has put their own numbers in: what they cleared stays cleared.
  const typed = useRef(new Set<string>())
  const scroller = useRef<ScrollViewInstance>(null)
  const [paneHeight, setPaneHeight] = useState(0)
  const window = useWindowDimensions()
  // The clip's own shape at a phone's width, and never so tall that the button leaves the screen.
  const pictureHeight = Math.round(Math.min(340, window.width / 1.147, window.height * 0.4))
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [exercisesSheet, setExercisesSheet] = useState<ExercisesSheetMode | null>(null)
  // Spoken on native by announceForAccessibility; on web this text sits in a live region.
  const [announcement, setAnnouncement] = useState('')
  const [toast, setToast] = useState('')
  const [supersetOpen, setSupersetOpen] = useState(false)
  // On web, a jump or a phase change unmounts the control focus would go back to, so focus is
  // put on its counterpart in the new phase instead of falling to the page.
  const switcherRef = useRef<PressableInstance>(null)
  const minimizeRef = useRef<PressableInstance>(null)
  const pendingFocus = useRef<typeof switcherRef | null>(null)

  const setPhase = (p: typeof phase) => setGymState(p, activeIdx, activeSetIdx)
  const onSetActiveIdx = (i: number) => setGymState(phase, i, 0)
  const setActiveSetIdx = (i: number) => setGymState(phase, activeIdx, i)
  // A jump lands on the exercise's first set still to do, not on set 1 when that is logged.
  // In a superset it lands on the group's first step still to do, which can be another member.
  const openExercise = (i: number) => {
    const rows = session?.exercises ?? []
    const to = groupOf(rows, i) ? nextSupersetTarget(rows, i, -1) : null
    if (to) setGymState('exercise', to.exIdx, to.setIdx)
    else setGymState('exercise', i, Math.max(0, nextIncompleteSet(rows[i]?.sets ?? [], -1)))
  }
  const announce = (message: string) => {
    setAnnouncement(message)
    AccessibilityInfo.announceForAccessibility(message)
  }

  useEffect(() => {
    setEditing(null)
    scroller.current?.scrollTo({ y: 0, animated: false })
  }, [activeIdx])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    const target = pendingFocus.current
    if (!web || !target || exercisesSheet) return
    pendingFocus.current = null
    // The switcher's comes after the sheet has finished closing, so the sheet's own focus
    // restore cannot undo it.
    setTimeout(() => target.current?.focus(), target === switcherRef ? SHEET_ANIM_MS + 50 : 0)
  }, [phase, activeIdx, exercisesSheet])

  // Jump to a newly added exercise
  const prevLenRef = useRef(session?.exercises.length ?? 0)
  useEffect(() => {
    const len = session?.exercises.length ?? 0
    if (len > prevLenRef.current) onSetActiveIdx(len - 1)
    prevLenRef.current = len
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.exercises.length])

  // Clamp a stale activeIdx that points past the list (e.g. after removing the last
  // exercise) HERE in an effect — never during render. Correcting store state inside the
  // render body throws "state update in render" and can spin a reload loop.
  useEffect(() => {
    const len = session?.exercises.length ?? 0
    if (len > 0 && activeIdx >= len) setGymState(phase, len - 1, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, session?.exercises.length])

  // The sheet stays OPEN when this fails. The session is intact and the server may
  // be reachable again in a moment, so the retry belongs under the finger that just
  // tapped Finish - the alternative, dismissing to a banner at the top of a scrolled
  // list, is what #145 felt like from the user's seat.
  const finish = useAsyncAction(async () => {
    const result = await finishWorkout()
    if (result === 'saved') haptic.success()
    else haptic.tap()
    minimizeGym()
    router.replace('/workouts')
  }, t('workouts.active.saveFailed'))

  if (!session) return null

  const { done: completedSets, total: totalSets } = sessionProgress(session.exercises)
  const allDone = completedSets === totalSets && totalSets > 0
  const finishCopy = finishConfirmCopy(t, completedSets, totalSets, session.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.completed).length, 0))


  const handleMinimize = () => {
    minimizeGym()
    // Web navigates away from /workout/active so the list UI doesn't show underneath.
    if (pathname === '/workouts/active') router.replace('/workouts')
  }

  const handleRemoveExercise = () => {
    removeExercise(activeIdx)
    const newLen = session.exercises.length - 1
    if (newLen === 0) { setPhase('overview'); return }
    onSetActiveIdx(Math.min(activeIdx, newLen - 1))
  }

  const addExerciseFromPicker = (exercise: Exercise) => {
    addExercise(newSessionExercise(exercise))
    setShowPicker(false)
  }

  // Render FUNCTIONS, not nested components. A component defined inside the render body
  // gets a fresh function identity every render, so React unmounts+remounts its whole
  // subtree each time (reloading images + the muscle diagram). Called as plain functions,
  // their returned elements reconcile by real type (SafeAreaView/View) — no remount.
  const overlay = (children: React.ReactNode) => (
    <GymFrame onClose={handleMinimize}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }} className="bg-surface-base">
      {children}
      {web && announcement ? (
        <Text role="status" aria-live="polite" testID="gym-announcement" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}>{announcement}</Text>
      ) : null}
      {/* Docked in-flow below every phase's bottom actions so it never covers them; owns
          the bottom safe-area inset while shown. */}
      {phase === 'exercise' ? null : <RestTimerBanner />}
      <ConfirmSheet
        open={confirmFinish}
        icon={finishCopy.nothingToSave ? Trash2 : Flag}
        destructive={finishCopy.nothingToSave}
        title={finishCopy.title}
        summary={confirmFinish && !finishCopy.nothingToSave ? sessionFinishLine(t, session, settings.weight_unit) || undefined : undefined}
        message={finishCopy.message}
        confirmLabel={finishCopy.confirmLabel} busyLabel={t('common.saving')} cancelLabel={t('workouts.active.keepGoing')} busy={finish.busy}
        error={finish.error}
        onConfirm={() => {
          if (finishCopy.nothingToSave) { setOutcome({ kind: 'discarded', session }); cancelSession(); handleMinimize() } else void finish.run()
        }} onCancel={() => { setConfirmFinish(false); finish.reset() }}
      />
      <ConfirmSheet
        open={confirmCancel}
        icon={Trash2} destructive
        title={t('gym.discard.title')}
        message={t('gym.discard.message')}
        confirmLabel={t('gym.discard.confirm')} cancelLabel={t('workouts.active.keepGoing')}
        onConfirm={() => { setOutcome({ kind: 'discarded', session }); cancelSession(); handleMinimize() }}
        onCancel={() => setConfirmCancel(false)}
      />
      <ConfirmSheet
        open={confirmRemove}
        icon={Trash2} destructive
        title={t('gym.removeConfirm.title')}
        message={t('gym.removeConfirm.message', { name: session.exercises[activeIdx]?.exercise.name ?? '', count: session.exercises[activeIdx]?.sets.filter((st) => st.completed).length ?? 0 })}
        confirmLabel={t('gym.removeConfirm.confirm')} cancelLabel={t('workouts.active.keepGoing')}
        onConfirm={() => { setConfirmRemove(false); handleRemoveExercise() }}
        onCancel={() => setConfirmRemove(false)}
      />
      {showPicker ? (
        <ExercisePicker
          selectedIds={session.exercises.map((e) => e.exercise_id)}
          onSelect={addExerciseFromPicker}
          onClose={() => setShowPicker(false)}
        />
      ) : null}
      <GymExercisesSheet
        open={exercisesSheet}
        exercises={session.exercises.map((e, i) => ({
          name: e.exercise.name, ...progressOf(e.sets), finished: exerciseDone(e.sets),
          superset: supersetInfo(session.exercises, i),
          imageUrl: e.exercise.image_url, muscles: e.exercise, photo: { exerciseId: e.exercise_id, photoId: e.exercise.photo_id }, colorIndex: groupColorIndex(session.exercises, i),
        }))}
        rowKeys={occurrenceKeys(session.exercises.map((e) => e.exercise_id))}
        current={activeIdx}
        onJump={(i) => { pendingFocus.current = switcherRef; setExercisesSheet(null); if (i !== activeIdx) openExercise(i) }}
        onMove={moveExercise}
        onClose={() => setExercisesSheet(null)}
      />
      <SupersetSheet
        visible={supersetOpen}
        currentName={session.exercises[activeIdx]?.exercise.name ?? ''}
        currentIndex={activeIdx}
        candidates={pairCandidates}
        restLabel={restLabel(session.exercises[activeIdx]?.rest_seconds ?? settings.rest_seconds_default ?? 90)}
        onCreate={pairExercise}
        onClose={() => setSupersetOpen(false)}
      />
      {/* iOS Done bar above the numeric keyboard (the reps/weight NumberFields link it). */}
      <KeyboardDoneAccessory />
    </SafeAreaView>
    </GymFrame>
  )

  // Whole-workout actions: a dropdown on web, an action sheet on a phone (Menu / Menu.web).
  // Minimize is the ⌄ beside it, not an item here. Discard still asks first. The overview
  // already shows the list, its Add Exercise and its reorder button, so there only Discard.
  const onExerciseScreen = phase !== 'overview'
  const activeGroup = groupOf(session.exercises, activeIdx)
  const pairCandidates = session.exercises.flatMap((e, index) =>
    index === activeIdx || (activeGroup && index >= activeGroup.start && index <= activeGroup.end)
      ? []
      : [{ index, name: e.exercise.name, muscle: muscleLabel(e.exercise.muscle_group), imageUrl: e.exercise.image_url, muscles: e.exercise, photo: { exerciseId: e.exercise_id, photoId: e.exercise.photo_id } }])

  // The store has no "pair" action, so the result of pairWith is written whole and the positional
  // indices (screen, running rest) follow the row that was moved, as moveExercise does.
  const pairExercise = (partner: number) => {
    const rows = session.exercises
    const next = pairWith(rows, activeIdx, partner)
    setSupersetOpen(false)
    if (next === rows) return
    const reordered = next.some((r, k) => r.exercise !== rows[k].exercise)
    const to = partner < activeIdx ? activeIdx : activeIdx + 1
    useWorkoutSession.getState().restoreSession({ ...session, exercises: next })
    if (reordered) {
      const st = useWorkoutSession.getState()
      setGymState(st.gymPhase, remapIndex(st.gymExIdx, partner, to), st.gymSetIdx)
      if (st.restExIdx != null) useWorkoutSession.setState({ restExIdx: remapIndex(st.restExIdx, partner, to) })
    }
    announce(t('workouts.superset.linkedA11y', { a: rows[activeIdx].exercise.name, b: rows[partner].exercise.name }))
  }

  // Taking one member out: split after it, and before it when it is not the first.
  const removeFromSuperset = () => {
    if (!activeGroup) return
    const names = { a: session.exercises[activeIdx].exercise.name, b: session.exercises[activeIdx + 1]?.exercise.name ?? session.exercises[activeIdx - 1]?.exercise.name ?? '' }
    if (activeIdx < activeGroup.end) unlinkFromNext(activeIdx)
    if (activeIdx > activeGroup.start) unlinkFromNext(activeIdx - 1)
    announce(t('workouts.superset.unlinkedA11y', names))
  }
  const menuItems: MenuItem[] = [
    ...(onExerciseScreen ? [{ label: t('gym.menu.addExercise'), icon: Plus, onSelect: () => setShowPicker(true) }] : []),
    ...(onExerciseScreen && session.exercises.length > 1
      ? [{ label: t('workouts.reorder.title'), icon: ArrowUpDown, onSelect: () => setExercisesSheet('reorder') }]
      : []),
    ...(onExerciseScreen ? [{ label: t('gym.menu.allExercises'), icon: List, onSelect: () => setExercisesSheet('list') }] : []),
    ...(onExerciseScreen && activeGroup
      ? [{ label: t('workouts.superset.menuRemove', { letter: activeGroup.letter }), icon: Unlink2, onSelect: removeFromSuperset }]
      : onExerciseScreen && pairCandidates.length > 0
        ? [{ label: t('workouts.superset.menuPair'), icon: Link2, onSelect: () => setSupersetOpen(true) }]
        : []),
    // With Back gone from the exercise screens, this is the way to the overview.
    ...(onExerciseScreen
      ? [{ label: t('gym.menu.overview'), icon: LayoutList, onSelect: () => { pendingFocus.current = minimizeRef; setPhase('overview') } }]
      : []),
    ...(onExerciseScreen ? [{ label: t('gym.nav.finishWorkout'), icon: Flag, onSelect: () => setConfirmFinish(true) }] : []),
    { label: t('gym.discardWorkout'), icon: Trash2, destructive: true, separated: true, onSelect: () => setConfirmCancel(true) },
  ]
  const setProgress = t('workouts.active.setProgress', { done: completedSets, total: totalSets })
  const moreMenu = (over = false) => (
    <Menu
      label={t('gym.menu.more')}
      title={t('gym.workout')}
      subtitle={session.name ? t('gym.menu.subtitle', { name: session.name, sets: setProgress }) : setProgress}
      items={menuItems}
      className={over ? 'h-11 w-11 items-center justify-center rounded-full bg-black/45 active:opacity-70' : 'h-11 w-11 items-center justify-center rounded-xl active:bg-surface-muted'}
    >
      <Ellipsis size={over ? 22 : 20} color={over ? '#ffffff' : colors.txMuted} />
    </Menu>
  )

  // Over a picture the two sit on a dark disc, which reads on any frame of a clip.
  const OVER = 'h-11 w-11 items-center justify-center rounded-full bg-black/45 active:opacity-70'
  const minimizeButton = (over = false) => (
    <Pressable ref={minimizeRef} onPress={handleMinimize} accessibilityRole="button" accessibilityLabel={t('gym.minimize')} className={over ? `${OVER} ${interactive('')}` : `h-11 w-11 items-center justify-center rounded-xl active:bg-surface-muted ${interactive('hover:bg-surface-muted')}`}>
      <ChevronDown size={over ? 22 : 20} color={over ? '#ffffff' : colors.txMuted} />
    </Pressable>
  )
  const controls = (over: boolean) => (
    <View pointerEvents="box-none" className={`flex-row items-center justify-between ${over ? 'absolute left-2 right-2 top-2' : ''}`}>
      {minimizeButton(over)}
      {over ? null : <ElapsedClock startedAt={session.started_at} done={completedSets} total={totalSets} />}
      {moreMenu(over)}
    </View>
  )

  // ── Overview ──────────────────────────────────────────────
  if (phase === 'overview') {
    const muscles = [...new Set(session.exercises.map((e) => e.exercise.muscle_group))].length
    return overlay(
      <>
        <View className="flex-row items-center justify-between gap-2 border-b border-surface-border px-3 pb-3 pt-1.5">
          {minimizeButton()}
          <View className="min-w-0 flex-1">
            <AppText variant="label" color="muted">{t('gym.workout')}</AppText>
            <AppText variant="heading" headingLevel={1} numberOfLines={1}>{session.name}</AppText>
          </View>
          <View className="flex-row items-center gap-1">
            {session.exercises.length > 1 ? (
              <Pressable onPress={() => setExercisesSheet('reorder')} accessibilityRole={WEB_BUTTON} accessibilityLabel={t('workouts.reorder.title')} className={`h-11 w-11 items-center justify-center rounded-xl active:bg-surface-muted ${interactive('hover:bg-surface-muted')}`}>
                <ArrowUpDown size={18} color={colors.txMuted} />
              </Pressable>
            ) : null}
            {moreMenu()}
          </View>
        </View>

        <View className="flex-row border-b border-surface-border px-5 py-4">
          {[
            { v: session.exercises.length, l: t('gym.overview.exercises') },
            { v: totalSets, l: t('gym.overview.totalSets') },
            { v: muscles, l: t('gym.overview.muscles') },
          ].map((s) => (
            <View key={s.l} className="flex-1 items-center">
              <Text className="font-display text-xl text-tx-primary" style={{ fontVariant: ['tabular-nums'] }}>{s.v}</Text>
              <AppText variant="label" color="muted" className="mt-0.5">{s.l}</AppText>
            </View>
          ))}
        </View>

        {/* Focusable on web so a keyboard can scroll a long list: its rows are not buttons. */}
        <ScrollView focusable={web} className="flex-1" contentContainerStyle={{ padding: 20, gap: 8 }}>
          {session.exercises.length === 0 ? (
            <View className="items-center gap-3 py-16">
              <Dumbbell size={40} color={colors.txMuted} />
              <AppText variant="body" color="muted">{t('gym.overview.empty')}</AppText>
            </View>
          ) : (
            session.exercises.map((ex, i) => {
              const done = exerciseDone(ex.sets)
              return (
                <View key={i} className={`flex-row items-center gap-3 rounded-2xl border p-3 ${done ? 'border-brand-500/30 bg-brand-500/5' : 'border-surface-border bg-surface-base'}`}>
                  <View className="h-8 w-8 items-center justify-center rounded-full border border-surface-border bg-surface-muted">
                    <Text className="font-sans-bold text-sm" style={{ color: done ? accent : colors.txMuted }}>{i + 1}</Text>
                  </View>
                  <ExerciseImage url={ex.exercise.image_url} muscles={ex.exercise} photo={{ exerciseId: ex.exercise_id, photoId: ex.exercise.photo_id }} />
                  <View className="flex-1">
                    <AppText variant="bodySemibold" numberOfLines={1}>{ex.exercise.name}</AppText>
                    <View className="mt-0.5 flex-row items-center gap-2">
                      <MuscleBadge muscle={ex.exercise.muscle_group} border />
                      {supersetInfo(session.exercises, i) ? <SupersetMarker {...supersetInfo(session.exercises, i)!} /> : null}
                      <AppText variant="caption" color="muted">{t('common.count.sets', { count: progressOf(ex.sets).total })}</AppText>
                    </View>
                  </View>
                  {done ? <CheckCircle2 size={16} color={accent} /> : null}
                </View>
              )
            })
          )}
        </ScrollView>

        <View className="gap-2 border-t border-surface-border px-5 pt-4" style={{ paddingBottom: restShown ? 16 : insets.bottom + 16 }}>
          <Pressable onPress={() => setShowPicker(true)} accessibilityRole={WEB_BUTTON} className={`flex-row items-center justify-center gap-2 rounded-2xl border border-surface-border bg-surface-muted py-3 active:scale-95 ${interactive('hover:bg-surface-border')}`}>
            <Plus size={16} color={colors.txSecondary} />
            <Text className="font-sans-semibold text-sm text-tx-secondary">{t('workouts.active.addExercise')}</Text>
          </Pressable>
          {session.exercises.length > 0 ? (
            <Pressable onPress={() => openExercise(firstOpenExercise(session.exercises))} accessibilityRole={WEB_BUTTON} className={`flex-row items-center justify-center gap-2 rounded-2xl bg-primary py-4 active:scale-95 ${interactive('hover:bg-primary-hover')}`}>
              <Play size={20} color={colors.txInverse} />
              <Text className="font-sans-bold text-base text-tx-inverse">{completedSets > 0 ? t('gym.overview.continueWorkout') : t('gym.overview.startWorkout')}</Text>
            </Pressable>
          ) : null}
        </View>
      </>,
    )
  }

  // A stale/out-of-range index just renders nothing for one frame; the clamp effect
  // above fixes activeIdx (no store writes during render).
  const ex = session.exercises[activeIdx]
  if (!ex) return null
  const type = trackingTypeOf(ex.exercise)
  const inputs = setInputs(type)

  // ── Exercise info ─────────────────────────────────────────
  if (phase === 'exercise-info') {
    const exercise = ex.exercise
    const helps = (exercise.secondary_muscles ?? []).filter((m) => m !== exercise.muscle_group)
    return overlay(
      <>
        <ScrollView focusable={web} className="flex-1" contentContainerStyle={{ paddingBottom: 24 }}>
          <View>
            <ExerciseClip exercise={exercise} height={pictureHeight} />
            {controls(true)}
          </View>
          <View className="px-7 pt-5">
            <AppText variant="title" className="text-[26px]" headingLevel={1}>{exercise.name}</AppText>
            <View accessible accessibilityLabel={musclesSentence(t, exercise)} className="mt-4 flex-row items-center gap-5">
              <MuscleFigures data={worked([exercise.muscle_group], helps)} height={190} gap={2} />
              <View className="min-w-0 flex-1">
                <AppText className="text-xl font-sans-semibold">{muscleChipLabel(exercise.muscle_group)}</AppText>
                {helps.map((m) => <AppText key={m} color="muted" className="text-lg">{muscleChipLabel(m)}</AppText>)}
              </View>
            </View>
            <HowToSteps key={exercise.id} exercise={exercise} />
            <AppText variant="heading" className="mt-8" headingLevel={3}>{t('gym.info.restTitle')}</AppText>
            <View className="mt-3">
              <RestPicker value={ex.rest_seconds ?? (settings.rest_seconds_default ?? 90)} onChange={(secs) => setExerciseRest(activeIdx, secs)} />
            </View>
            <ClipCredit slug={exercise.slug} className="mt-8" />
          </View>
        </ScrollView>
        <View className="px-7 pt-3" style={{ paddingBottom: restShown ? 16 : insets.bottom + 24 }}>
          <HeroButton title={t('gym.lift.back')} onPress={() => setPhase('exercise')} />
        </View>
      </>,
    )
  }

  // ── The set being lifted, or the rest after it ────────────
  const allSetsComplete = exerciseDone(ex.sets)
  const completedHere = ex.sets.filter((s) => s.completed).length
  const progressHere = progressOf(ex.sets)
  const ords = setOrdinals(ex.sets)
  const ordInline = (sets: { is_warmup?: boolean }[], idx: number) => setOrdinalInline(t, setOrdinals(sets)[idx])
  const clampedSetIdx = Math.min(activeSetIdx, ex.sets.length - 1)
  const set = ex.sets[clampedSetIdx]
  if (!set) return null
  const lastSets = lastTimeBySet(ex.sets, lastTime[ex.exercise_id], type)
  const last = lastSets[clampedSetIdx]
  // Where to go once this exercise is done: the first one still open, if any.
  const openIdx = session.exercises.findIndex((r) => !exerciseDone(r.sets))
  const nextOpen = session.exercises.findIndex((r, i) => i > activeIdx && !exerciseDone(r.sets))
  const nextExIdx = nextOpen >= 0 ? nextOpen : openIdx

  // What a set is expected to be. Nothing typed and no weight planned: what was lifted in the set
  // before, else last time. Done logs what is on screen, so these numbers are written then.
  const expected = (i: number) => {
    const s = ex.sets[i]
    const empty = isSetEmpty(s) && inputs.reps && !typed.current.has(`${activeIdx}-${i}-${s.set_number}`)
    const before = empty && !s.is_warmup ? ex.sets.slice(0, i).findLast((p) => p.completed && !p.is_warmup) : undefined
    const was = empty ? (before ? { weight: before.actual_weight, reps: before.actual_reps } : lastSets[i]) : undefined
    return { weight: s.actual_weight || (inputs.weight ? was?.weight : 0) || 0, reps: s.actual_reps || was?.reps || 0 }
  }
  const settle = (i: number) => {
    const s = ex.sets[i]
    const want = expected(i)
    typed.current.add(`${activeIdx}-${i}-${s.set_number}`)
    if (want.weight !== s.actual_weight) updateSet(activeIdx, i, 'actual_weight', want.weight)
    if (want.reps !== s.actual_reps) updateSet(activeIdx, i, 'actual_reps', want.reps)
  }
  const partsOf = (i: number) => {
    const s = ex.sets[i]
    const want = expected(i)
    return effortParts(type, { weight: displayWeight(want.weight, wUnit), reps: want.reps, duration: s.duration ?? 0, distance: s.distance ?? 0 }, wUnit, t)
  }

  const completeSetAt = (setIdx: number) => {
    // Done typing this set: drop the keyboard so the rest doesn't come in under it.
    Keyboard.dismiss()
    if (!ex.sets[setIdx].completed) settle(setIdx)
    if (applyRestOnToggle(activeIdx, setIdx)) return
    // Satisfying "clunk" when a set lands (native-feel; web has none).
    haptic.commit()
    const rows = useWorkoutSession.getState().session?.exercises ?? []
    // Nothing is left to rest for.
    if (rows.every((r) => exerciseDone(r.sets))) useWorkoutSession.getState().clearRest()
    const to = nextSupersetTarget(rows, activeIdx, setIdx)
    if (!to) return
    if (to.exIdx === activeIdx) { setActiveSetIdx(to.setIdx); return }
    setGymState('exercise', to.exIdx, to.setIdx)
    const message = t('gym.superset.next', { name: rows[to.exIdx].exercise.name, set: ordInline(rows[to.exIdx].sets, to.setIdx) })
    announce(message)
    setToast(message)
  }

  const handleRemoveSet = (setIdx: number) => {
    removeSet(activeIdx, setIdx)
    setActiveSetIdx(Math.max(0, Math.min(clampedSetIdx, ex.sets.length - 2)))
  }

  const restGroup = restShown && restExIdx != null && restSetIdx != null ? groupOf(session.exercises, restExIdx) : null
  const roundView = !!restGroup && restExIdx != null && restSetIdx != null
    && activeIdx >= restGroup.start && activeIdx <= restGroup.end
    && roundRest(session.exercises, restExIdx, restSetIdx).rest

  let then = ''
  if (activeGroup && !set.completed) {
    const sim = session.exercises.map((r, k) => (k === activeIdx ? { ...r, sets: r.sets.map((s, si) => (si === clampedSetIdx ? { ...s, completed: true } : s)) } : r))
    const to = nextSupersetTarget(sim, activeIdx, clampedSetIdx)
    if (to) {
      const round = roundRest(sim, activeIdx, clampedSetIdx)
      const secs = sim[round.sourceExIdx]?.rest_seconds ?? settings.rest_seconds_default ?? 90
      const rests = round.rest && settings.rest_enabled !== false && secs > 0
      const args = { name: sim[to.exIdx].exercise.name, set: ordInline(sim[to.exIdx].sets, to.setIdx) }
      then = rests ? t('gym.superset.thenRest', { ...args, rest: restLabel(secs) }) : t('gym.superset.thenStraight', args)
    }
  }

  // The set's numbers, warm-up, effort and Remove, for whichever set was tapped.
  const editIdx = editing != null && editing < ex.sets.length ? editing : clampedSetIdx
  const edited = ex.sets[editIdx]
  const setSheet = (
    <SetOptionsSheet
      open={editing != null}
      onClose={() => setEditing(null)}
      setLabel={setOrdinalLabel(t, ords[editIdx])}
      exerciseName={ex.exercise.name}
      isWarmup={!!edited.is_warmup}
      rpe={edited.rpe}
      onWarmupChange={(on) => setWarmup(activeIdx, editIdx, on)}
      onRpeChange={(v) => setRpe(activeIdx, editIdx, v)}
      onRemove={ex.sets.length > 1 && !edited.completed ? () => handleRemoveSet(editIdx) : undefined}
    >
      <SetFields
        type={type}
        variant="tiles"
        unit={wUnit}
        value={{ weight: displayWeight(expected(editIdx).weight, wUnit), reps: expected(editIdx).reps, duration: edited.duration, distance: edited.distance }}
        onChange={(field, v) => {
          settle(editIdx)
          if (field === 'reps') updateSet(activeIdx, editIdx, 'actual_reps', v)
          else if (field === 'weight') updateSet(activeIdx, editIdx, 'actual_weight', displayToLbs(v, settings.weight_unit))
          else updateSet(activeIdx, editIdx, field, v)
        }}
        placeholders={{
          reps: edited.target_reps > 0 ? String(edited.target_reps) : undefined,
          weight: edited.target_weight > 0 ? String(displayWeight(edited.target_weight, wUnit)) : undefined,
        }}
        inputAccessoryViewID={KEYBOARD_DONE_ID}
        resetKey={`${activeIdx}-${editIdx}`}
        runningSince={edited.timer_started_at}
      />
    </SetOptionsSheet>
  )

  const setRows = (rows: ActiveSessionExercise, at: number, next: number) => {
    const names = setOrdinals(rows.sets)
    const here = at === activeIdx
    return rows.sets.map((s, i) => {
      const line = effortLine(here ? partsOf(i) : effortParts(trackingTypeOf(rows.exercise), { weight: displayWeight(s.actual_weight, wUnit), reps: s.actual_reps, duration: s.duration ?? 0, distance: s.distance ?? 0 }, wUnit, t))
      const summary = setOptionsSummary(t, !!s.is_warmup, s.rpe)
      return (
        <View key={i} className="min-h-12 flex-row items-center justify-between gap-2">
          <Pressable
            disabled={!here}
            onPress={() => setEditing(i)}
            accessibilityRole={WEB_BUTTON}
            accessibilityLabel={`${t(s.completed ? 'gym.set.chipDone' : 'gym.set.chip', { set: setOrdinalLabel(t, names[i]) })}, ${line}${summary ? `, ${summary}` : ''}`}
            className={`min-h-12 min-w-0 flex-1 flex-row flex-wrap content-center items-center gap-x-3 active:opacity-60 ${here ? interactive('hover:opacity-80') : ''}`}
          >
            <AppText color={s.completed ? 'muted' : 'primary'} className={`text-xl ${i === next ? 'font-sans-semibold' : ''}`} style={{ fontVariant: ['tabular-nums'] }}>{line}</AppText>
            {summary ? <AppText variant="caption" color="muted">{summary}</AppText> : null}
          </Pressable>
          {s.completed && here ? (
            <Pressable onPress={() => { setActiveSetIdx(i); completeSetAt(i) }} accessibilityRole={WEB_BUTTON} accessibilityLabel={`${t('gym.lift.undo')}, ${setOrdinalLabel(t, names[i])}`} className={`min-h-11 min-w-11 flex-row items-center justify-end active:opacity-60 ${interactive('hover:opacity-80')}`}>
              <AppText color="muted" className="text-xl">{t('gym.lift.done')}</AppText>
            </Pressable>
          ) : i === next ? <AppText className="text-xl font-sans-semibold">{t('gym.lift.next')}</AppText> : null}
        </View>
      )
    })
  }

  if (restShown && openIdx >= 0) {
    // The rest after an exercise's last set is before the next exercise.
    const ahead = allSetsComplete && nextExIdx >= 0 ? nextExIdx : activeIdx
    const aheadRows = session.exercises[ahead]
    return overlay(
      <>
        <View className="px-3 pt-1">{controls(false)}</View>
        <ScrollView focusable={web} className="flex-1" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 28, paddingTop: 4, paddingBottom: insets.bottom + 44 }}>
          <FirstWorkoutHint gym onSets={false} />
          {roundView && restExIdx != null && restSetIdx != null ? (
            <RoundComplete rows={session.exercises} restExIdx={restExIdx} restSetIdx={restSetIdx} wUnit={wUnit} />
          ) : (
            <>
              <AppText variant="title" className="text-[26px]" headingLevel={1}>{ahead === activeIdx ? aheadRows.exercise.name : t('gym.lift.nextExercise', { name: aheadRows.exercise.name })}</AppText>
              <View className="mt-3">{setRows(aheadRows, ahead, ahead === activeIdx ? clampedSetIdx : Math.max(0, nextIncompleteSet(aheadRows.sets, -1)))}</View>
            </>
          )}
          <View className="min-h-6 flex-1" />
          <RestPanel onSkip={() => {
            useWorkoutSession.getState().clearRest()
            if (ahead !== activeIdx) openExercise(ahead)
          }} />
        </ScrollView>
        {setSheet}
      </>,
    )
  }

  const timed = inputs.duration && !inputs.reps
  const running = set.timer_started_at != null
  // One button, which says what comes next.
  const main = allSetsComplete
    ? nextExIdx >= 0
      ? { title: t('gym.nav.nextExercise'), onPress: () => openExercise(nextExIdx) }
      : { title: t('gym.nav.finishWorkout'), onPress: () => setConfirmFinish(true) }
    : set.completed
      ? { title: t('gym.lift.go'), onPress: () => setActiveSetIdx(nextIncompleteSet(ex.sets, clampedSetIdx)) }
      : timed && running
        ? { title: t('gym.timer.stop'), testID: 'gym-set-timer', onPress: () => {
            stopSetTimer(activeIdx, clampedSetIdx)
            announce(t('gym.timer.stopped', { time: formatDuration(useWorkoutSession.getState().session?.exercises[activeIdx]?.sets[clampedSetIdx]?.duration ?? 0) }))
          } }
        : timed && !((set.duration ?? 0) > 0) && !((set.distance ?? 0) > 0)
          ? { title: t('gym.timer.start'), testID: 'gym-set-timer', onPress: () => { startSetTimer(activeIdx, clampedSetIdx); announce(t('gym.timer.started')) } }
          : { title: t('gym.lift.done'), onPress: () => completeSetAt(clampedSetIdx) }
  const parts = partsOf(clampedSetIdx)
  const position = ords[clampedSetIdx].warmup
    ? t('gym.lift.warmup', { number: ords[clampedSetIdx].ordinal })
    : t('gym.lift.set', { number: ords[clampedSetIdx].ordinal, total: progressHere.total })

  return overlay(
    <>
      <ScrollView
        ref={scroller}
        focusable={web}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        onLayout={(e) => setPaneHeight(e.nativeEvent.layout.height)}
      >
        <View style={{ minHeight: paneHeight }}>
          <View>
            <ExerciseClip exercise={ex.exercise} height={pictureHeight} onPress={() => setPhase('exercise-info')} pressLabel={t('gym.lift.howTo', { name: ex.exercise.name })} />
            {controls(true)}
          </View>
          <View className="flex-1 px-7 pt-4">
            <View className="flex-row items-baseline justify-between gap-3">
              {/* The heading holds the button: a screen reader drops a heading inside one. */}
              <View role="heading" aria-level={1} className="min-w-0 flex-shrink">
              <Pressable
                ref={switcherRef}
                testID="gym-exercise-switcher"
                onPress={() => setExercisesSheet('list')}
                accessibilityRole="button"
                accessibilityLabel={[t('gym.exercises.switcher', { current: activeIdx + 1, total: session.exercises.length, name: ex.exercise.name }), ...(activeGroup ? [t('workouts.superset.position', supersetInfo(session.exercises, activeIdx)!)] : [])].join(', ')}
                className={`min-h-11 min-w-0 flex-shrink justify-center active:opacity-60 ${interactive('hover:opacity-80')}`}
              >
                <AppText variant="title" className="text-[26px] leading-8">{ex.exercise.name}</AppText>
              </Pressable>
              </View>
              <AppText color="muted" className="shrink-0 text-lg" style={{ fontVariant: ['tabular-nums'] }}>{position}</AppText>
            </View>
            <AppText color="muted" className="text-lg" numberOfLines={2}>{musclesLine(ex.exercise)}</AppText>
            {activeGroup ? (
              <AppText testID="gym-superset-pill" color="secondary" className="mt-1 text-base">
                {t('gym.superset.pill', { letter: activeGroup.letter, n: Math.min(currentRound(session.exercises, activeGroup.start, activeGroup.end) + 1, totalRounds(session.exercises, activeGroup.start, activeGroup.end)), total: totalRounds(session.exercises, activeGroup.start, activeGroup.end) })}
              </AppText>
            ) : null}
            <FirstWorkoutHint gym />
            <View className="min-h-4 flex-1" />
            <BigEffort
              parts={parts}
              label={t('gym.lift.edit', { set: setOrdinalInline(t, ords[clampedSetIdx]), value: effortLine(parts) })}
              onPress={() => setEditing(clampedSetIdx)}
              since={set.timer_started_at}
              base={set.duration ?? 0}
            />
            {then ? <AppText testID="gym-superset-then" color="muted" className="mt-2 text-base">{then}</AppText> : null}
            <View className="mt-6"><HeroButton {...main} /></View>
            <Pressable
              onPress={() => scroller.current?.scrollTo({ y: paneHeight - 24, animated: true })}
              accessibilityRole={WEB_BUTTON}
              className={`h-12 items-center justify-center active:opacity-60 ${interactive('hover:opacity-80')}`}
            >
              <AppText color="muted" className="text-base">{t('gym.lift.more')}</AppText>
            </Pressable>
          </View>
        </View>

        <View className="px-7 pt-6" style={{ paddingBottom: insets.bottom + 40 }}>
          {setRows(ex, activeIdx, allSetsComplete ? -1 : clampedSetIdx)}
          <TextRow label={t('workouts.active.addSet')} onPress={() => { addSet(activeIdx); setActiveSetIdx(ex.sets.length) }} />
          {last ? (
            <LastTimeLine
              set={set} last={last} unit={wUnit} setLabel={setOrdinalInline(t, ords[clampedSetIdx])} exerciseName={ex.exercise.name}
              onRepeat={() => {
                updateSet(activeIdx, clampedSetIdx, 'actual_reps', last.reps)
                updateSet(activeIdx, clampedSetIdx, 'actual_weight', last.weight)
                typed.current.add(`${activeIdx}-${clampedSetIdx}-${set.set_number}`)
                completeSetAt(clampedSetIdx)
              }}
            />
          ) : null}
          <View className="my-4 rounded-xl bg-surface-overlay px-4">
            <ExerciseNotes key={`${activeIdx}-${ex.exercise_id}`} exIdx={activeIdx} notes={ex.notes} onSave={updateExerciseNotes} />
          </View>
          {!allSetsComplete ? (
            <TextRow label={t('gym.removeExercise')} quiet onPress={() => (completedHere > 0 ? setConfirmRemove(true) : handleRemoveExercise())} />
          ) : null}
        </View>
      </ScrollView>
      {toast ? <NextToast text={toast} /> : null}
      {setSheet}
    </>,
  )
}

// The steps, read from the server when the workout's own copy of the exercise came without them.
// Offline there are none to show, and the clip and the muscles still are.
function HowToSteps({ exercise }: { exercise: Exercise }) {
  const [full, setFull] = useState(exercise)
  const missing = exerciseSteps(exercise).length === 0 && !exercise.is_custom
  useEffect(() => {
    if (!missing) return
    let live = true
    client.exerciseAPI.get(exercise.id).then((e) => { if (live) setFull(e) }, () => {})
    return () => { live = false }
  }, [exercise.id, missing])
  const steps = exerciseSteps(missing ? full : exercise)
  if (steps.length === 0) return null
  return (
    <View className="mt-6 gap-3">
      {steps.map((step, i) => (
        <View key={i} className="flex-row gap-3">
          {exercise.is_custom ? null : <AppText color="muted" className="w-6 text-[17px] leading-6">{`${i + 1}.`}</AppText>}
          <AppText className="min-w-0 flex-1 text-[17px] leading-6">{step}</AppText>
        </View>
      ))}
    </View>
  )
}

function TextRow({ label, onPress, quiet = false }: { label: string; onPress: () => void; quiet?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={WEB_BUTTON} accessibilityLabel={label} className={`min-h-12 justify-center active:opacity-60 ${interactive('hover:opacity-80')}`}>
      <AppText color={quiet ? 'muted' : 'primary'} className="text-xl">{label}</AppText>
    </Pressable>
  )
}
