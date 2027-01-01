import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import { format, subDays } from 'date-fns'
import {
  dayToLocalDate, formatDay, mergePendingFood, uiMessage, useAsyncAction, useTranslation, type FoodLog, type UiMessage,
} from '@lyftr/shared'
import { Alert, AppText, Button, DateInput, ErrorState, Sheet, Skeleton } from '../ui'
import { client, useAuthStore, useServerStore } from '../../lib/lyftr'
import { pendingAsFoodLog, useLogUploads } from '../../lib/pendingUploads'
import { copyFood } from '../../lib/saveLog'

const dayBefore = (day: string) => format(subDays(dayToLocalDate(day), 1), 'yyyy-MM-dd')

// Logs another day's food again on `day`: what the server holds for it and what still waits on
// this phone. What the server refused is left out, as it would be refused again.
export function CopyDaySheet({ open, day, onClose, onCopied }: {
  open: boolean
  day: string
  onClose: () => void
  onCopied: (count: number, queued: boolean) => void
}) {
  const { t } = useTranslation()
  const titleId = useId()
  const [from, setFrom] = useState(() => dayBefore(day))
  const [loaded, setLoaded] = useState<{ day: string; logs: FoodLog[] } | null>(null)
  const [error, setError] = useState<UiMessage | null>(null)
  const userId = useAuthStore((s) => s.user?.id)
  const serverUrl = useServerStore((s) => s.serverUrl)
  const uploads = useLogUploads()

  // Only the day now picked may answer.
  const request = useRef(0)
  const load = useCallback((picked: string) => {
    const id = ++request.current
    setError(null)
    return client.foodAPI.list(picked)
      .then((logs) => {
        if (!Array.isArray(logs)) throw new Error('unreadable')
        if (id === request.current) setLoaded({ day: picked, logs })
      })
      .catch((cause) => { if (id === request.current) setError({ key: 'errors.unknown', cause }) })
  }, [])

  useEffect(() => { if (open) setFrom(dayBefore(day)) }, [open, day])
  const same = from === day
  useEffect(() => { if (open && !same) void load(from) }, [open, same, from, load])

  const foods = useMemo(() => {
    if (loaded?.day !== from || userId == null) return null
    const waiting = mergePendingFood(loaded.logs, null, uploads, from, serverUrl, userId).pending.filter((e) => e.state === 'pending')
    return [...loaded.logs, ...waiting.map(pendingAsFoodLog)]
  }, [loaded, from, uploads, serverUrl, userId])

  const copy = useAsyncAction(async (list: FoodLog[]) => {
    const { queued } = await copyFood(list, day)
    onCopied(list.length, queued)
    onClose()
  }, t('food.copyDay.failed'))
  const { reset } = copy
  useEffect(() => { if (open) reset() }, [open, from, reset])

  return (
    <Sheet open={open} onClose={onClose} haptic="selection" labelledBy={titleId}>
      <View className="gap-4 px-5 pb-2">
        <View className="gap-1">
          <AppText nativeID={titleId} variant="heading">{t('food.copyDay.title')}</AppText>
          <AppText variant="caption" color="muted">{t('food.copyDay.into', { day: formatDay(day, 'monthDayYear') })}</AppText>
        </View>
        <DateInput label={t('food.copyDay.from')} value={from} onChange={setFrom} maximumDate={new Date()} />
        <View accessibilityLiveRegion="polite" role="status" className="min-h-11 justify-center">
          {same ? (
            <AppText variant="body" color="muted">{t('food.copyDay.sameDay')}</AppText>
          ) : error ? (
            <ErrorState title={t('food.copyDay.loadFailed')} message={uiMessage(error)} onRetry={() => { void load(from) }} />
          ) : !foods ? (
            <Skeleton width="60%" height={18} />
          ) : foods.length === 0 ? (
            <AppText variant="body" color="muted">{t('food.copyDay.empty')}</AppText>
          ) : (
            <AppText variant="body" color="secondary" numberOfLines={3}>{foods.map((f) => f.name).join(', ')}</AppText>
          )}
        </View>
        {copy.error ? <Alert variant="error" size="compact">{copy.error}</Alert> : null}
        <Button
          title={copy.busy ? t('food.copyDay.copying') : foods?.length && !same ? t('food.copyDay.action', { count: foods.length }) : t('food.copyDay.title')}
          onPress={() => { if (foods) void copy.run(foods) }}
          loading={copy.busy}
          disabled={same || error != null || !foods?.length || copy.busy}
        />
      </View>
    </Sheet>
  )
}
