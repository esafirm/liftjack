import { router } from 'expo-router'
import { displayWeight, entryDay, formatDay, formatNumber, useAsyncAction, useTranslation, weightShort, type WeightLog } from '@liftjack/shared'
import { ListEntry, type UploadStatus } from '../ui'
import { haptic } from '../../lib/haptics'
import { client } from '../../lib/liftjack'

interface Props {
  item: WeightLog
  /** The next (older) entry, for the change since it. */
  next?: WeightLog
  unit: 'lbs' | 'kg'
  /** Called after a successful server delete: the screen reloads list, stats and chart. */
  onDeleted: (id: number) => void
  /** A weigh-in that is only on this device. */
  status?: UploadStatus
}

export function WeightEntryRow({ item, next, unit, onDeleted, status }: Props) {
  const { t } = useTranslation()
  const wUnit = weightShort(unit)
  const weight = formatNumber(displayWeight(item.weight, unit))
  const date = formatDay(entryDay(item), 'monthDayYear')
  const change = next ? item.weight - next.weight : 0
  const named = { weight, unit: wUnit, date }
  const remove = useAsyncAction(async () => {
    await client.weightAPI.delete(item.id)
    haptic.success()
    onDeleted(item.id)
  }, t('weight.deleteFailed'))

  return (
    <ListEntry
      href={`/weight/${item.id}`}
      onPress={() => router.push(`/weight/${item.id}`)}
      label={status ? `${weight} ${wUnit}, ${date}` : t('weight.row.link', named)}
      title={`${weight} ${wUnit}`}
      lines={[
        change === 0 ? date : `${date}, ${change > 0 ? '+' : '−'}${formatNumber(displayWeight(Math.abs(change), unit))}`,
        item.notes,
      ]}
      optionsLabel={t('weight.row.options', named)}
      editLabel={t('weight.row.editNamed', named)}
      deleteLabel={t('weight.row.deleteNamed', named)}
      onEdit={() => router.push(`/weight/${item.id}?edit=1`)}
      remove={remove}
      confirm={{ title: t('weight.deleteTitle'), subject: t('weight.deleteSubject', named) }}
      status={status}
      testIdPrefix="weight"
    />
  )
}
