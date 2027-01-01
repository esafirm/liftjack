import { useEffect, useState } from 'react'
import { Platform, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Pencil, Trash2 } from '../../../src/components/ui/icons'
import { useAsyncAction, uiMessage, isNotFound, dayToInstant, displayWeight, maxWeight, resolveWeightLbs, weightError, weightShort, withinCap, type WeightLog, entryDay, BODYWEIGHT_STEP, clampStep, formatDay, useTranslation, type UiMessage } from '@liftjack/shared'
import { Alert,
  AppText, Button, Card, ConfirmSheet, DateInput, ErrorState, Field, IconButton, DetailPage, NumberField,
  KeyboardDoneAccessory, KEYBOARD_DONE_ID, Screen, StepperTile, deleteConfirmProps,
} from '../../../src/components/ui'
import { client, useSettingsStore } from '../../../src/lib/liftjack'
import { useSessionPillInset } from '../../../src/components/workouts/SessionPill'

// Web centres the entry in a narrower column than the screen default: a single entry at
// the list's width is a stretched phone card. Native keeps the full width.

export default function WeightDetail() {
  const pillInset = useSessionPillInset()
  const { t } = useTranslation()
  const { id, edit } = useLocalSearchParams<{ id: string; edit?: string }>()
  const settings = useSettingsStore((s) => s.settings)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const unit = settings.weight_unit
  const wUnit = weightShort(unit)

  const [log, setLog] = useState<WeightLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<UiMessage | null>(null)
  const [gone, setGone] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  // Edit mode
  const [editing, setEditing] = useState(false)
  const [editWeight, setEditWeight] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editNotes, setEditNotes] = useState('')
  // The value the box was rejected for, not the sentence, so the banner follows a language switch.
  const [badWeight, setBadWeight] = useState<number | null>(null)

  // Delete confirm
  const [confirming, setConfirming] = useState(false)

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/weight'))

  useEffect(() => {
    // A cold load (a bookmark, a reload) is the first screen to run, so nothing has read the
    // unit yet; the edit box is filled once, so it waits for it rather than filling in lbs.
    Promise.all([client.weightAPI.get(Number(id)), fetchSettings()])
      .then(([data]) => {
        setLog(data)
        setEditWeight(String(displayWeight(data.weight, useSettingsStore.getState().settings.weight_unit)))
        setEditDate(entryDay(data))
        setEditNotes(data.notes ?? '')
        // Deep-link from the list kebab's Edit action opens straight into edit mode.
        if (edit) setEditing(true)
      })
      .catch((err) => {
        setGone(isNotFound(err))
        setError({ key: 'errors.unknown', cause: err })
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, retryKey])

  const startEdit = () => {
    if (!log) return
    setEditWeight(String(displayWeight(log.weight, unit)))
    setEditDate(entryDay(log))
    setEditNotes(log.notes ?? '')
    setBadWeight(null)
    setEditing(true)
  }

  const saveEdit = useAsyncAction(async (entry: WeightLog) => {
    const updated = await client.weightAPI.update(entry.id, {
      // resolveWeightLbs keeps the original lbs when the shown 0.1 value is unchanged
      // (avoids kg round-trip drift); only converts when the user actually edited it.
      weight: resolveWeightLbs(editWeight, entry.weight, unit),
      notes: editNotes.trim(),
      logged_at: dayToInstant(editDate, entry.logged_at),
    })
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    setLog(updated)
    setEditing(false)
  }, t('common.saveFailed'))

  // `badWeight` is what this screen can say about the value in the box; the hook carries
  // what the server said. The entry is passed to run() because the guard above is what
  // proves it is not null.
  const handleSave = () => {
    if (!log || saveEdit.busy) return
    const w = parseFloat(editWeight)
    const wErr = weightError(w, unit)
    if (wErr) {
      setBadWeight(w)
      return
    }
    setBadWeight(null)
    void saveEdit.run(log)
  }

  // The catch here just closed up and left the screen unchanged, which is
  // indistinguishable from a tap that never registered. It says why now.
  const remove = useAsyncAction(async () => {
    if (!log) return
    await client.weightAPI.delete(log.id)
    goBack() // the list refetches on focus
  }, t('weight.deleteFailed'))

  const editError = badWeight == null ? '' : weightError(badWeight, unit) ?? ''

  if (loading) return <DetailPage loading back={{ onPress: goBack, label: t('weight.detail.backToWeight') }} />

  if (error || !log) {
    return (
      <Screen maxWidth="medium">
        <View className="flex-1 py-4">
          <ErrorState
            size="page"
            title={t('weight.detail.loadFailed')}
            message={error ? uiMessage(error) : t('weight.detail.gone')}
            onRetry={error && !gone ? () => { setError(null); setRetryKey((k) => k + 1) } : undefined}
            secondary={<Button title={t('weight.detail.backToWeight')} variant="secondary" onPress={goBack} />}
          />
        </View>
      </Screen>
    )
  }

  return (
    <DetailPage
      inset={pillInset}
      back={{ onPress: goBack, label: t('weight.detail.backToWeight') }}
      action={!editing ? (
        <View className="flex-row items-center gap-2">
          <Button size="sm" variant="secondary" icon={Pencil} title={t('common.edit')} onPress={startEdit} />
          <IconButton icon={Trash2} variant="danger" size="sm" label={t('weight.detail.deleteLabel')} onPress={() => setConfirming(true)} disabled={remove.busy} />
        </View>
      ) : undefined}
      overlay={<>
        <ConfirmSheet
          {...deleteConfirmProps({
            title: t('weight.deleteTitle'),
            subject: t('weight.deleteSubject', { date: formatDay(entryDay(log), 'longDate'), weight: displayWeight(log.weight, unit), unit: wUnit }),
          })}
          open={confirming}
          busy={remove.busy}
          error={remove.error}
          onConfirm={() => { void remove.run() }}
          onCancel={() => { setConfirming(false); remove.reset() }}
        />
        {/* iOS Done bar above the numeric keyboard (the edit weight NumberField links it). */}
        <KeyboardDoneAccessory />
      </>}
    >
      {editing ? null : (
        <View>
          <AppText color="muted" headingLevel={Platform.OS === 'web' ? 1 : undefined}>{formatDay(entryDay(log), 'weekdayDate')}</AppText>
          <View className="mt-1 flex-row items-baseline gap-2">
            <AppText variant="display" style={{ fontSize: 62, lineHeight: 64, letterSpacing: -2.5, fontVariant: ['tabular-nums'] }}>{displayWeight(log.weight, unit)}</AppText>
            <AppText color="muted" className="text-lg">{wUnit}</AppText>
          </View>
          {log.notes ? <AppText color="secondary" className="mt-3">{log.notes}</AppText> : null}
        </View>
      )}

      {/* Edit form */}
      {editing ? (
        <Card>
          <AppText variant="heading" className="mb-4">{t('weight.detail.editTitle')}</AppText>
          <View className="gap-4">
            {editError || saveEdit.error ? (
              <Alert variant="error" size="compact">{editError || saveEdit.error}</Alert>
            ) : null}

            <StepperTile
              label={t('common.weightWithUnit', { unit: wUnit })}
              required
              name={t('common.weightName')}
              step={BODYWEIGHT_STEP}
              onStep={(d) => setEditWeight(String(clampStep(parseFloat(editWeight) || 0, d, { min: 0, max: maxWeight(unit) })))}
            >
              <NumberField
                inputMode="decimal"
                value={editWeight}
                required
                onChange={(v) => withinCap(v, maxWeight(unit), editWeight) && setEditWeight(v)}
                placeholder="0"
                accessibilityLabel={t('weight.log.weightField')}
                inputAccessoryViewID={KEYBOARD_DONE_ID}
              />
            </StepperTile>

            <DateInput label={t('weight.detail.date')} value={editDate} onChange={setEditDate} maximumDate={new Date()} />

            <Field
              label={t('common.notes')}
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder={t('weight.notePlaceholder')}
              maxLength={200}
            />

            <View className="flex-row items-center gap-2 pt-1">
              <View className="flex-1">
                <Button title={t('common.cancel')} variant="secondary" onPress={() => { setEditing(false); setBadWeight(null) }} />
              </View>
              <View className="flex-1">
                <Button title={saveEdit.busy ? t('common.saving') : t('common.save')} onPress={handleSave} loading={saveEdit.busy} disabled={!(parseFloat(editWeight) > 0) || saveEdit.busy} />
              </View>
            </View>
          </View>
        </Card>
      ) : null}
    </DetailPage>
  )
}
