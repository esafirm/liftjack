import { formatLoggedAmount, useAsyncAction, useTranslation, type FoodLog } from '@liftjack/shared'
import { ListEntry, type UploadStatus } from '../ui'
import { haptic } from '../../lib/haptics'
import { client } from '../../lib/liftjack'
import { FoodThumb } from './FoodImage'
import { MacroSummary } from './MacroSummary'
import { mealLabel } from './nutritionMeta'

interface Props {
  entry: FoodLog
  /** Opens the entry's page. */
  onPress: () => void
  /** Opens the shared log and edit form. */
  onEdit: () => void
  /** Called after a successful server delete: the screen drops the row and reads the totals again. */
  onDeleted: (id: number) => void
  /** An entry that is only on this device. */
  status?: UploadStatus
}

export function FoodEntryRow({ entry, onPress, onEdit, onDeleted, status }: Props) {
  const { t } = useTranslation()
  const remove = useAsyncAction(async () => {
    await client.foodAPI.delete(entry.id)
    haptic.success()
    onDeleted(entry.id)
  }, t('food.entry.deleteFailed'))

  return (
    <ListEntry
      href={`/nutrition/${entry.id}`}
      onPress={onPress}
      label={entry.name}
      title={entry.name}
      titleLines={2}
      lead={<FoodThumb src={entry.image_url} />}
      lines={[
        [mealLabel(entry.meal), entry.servings !== 1 && formatLoggedAmount(entry)].filter(Boolean).join(', '),
        <MacroSummary key="macros" calories={entry.calories} protein={entry.protein} carbs={entry.carbs} fat={entry.fat} />,
      ]}
      optionsLabel={t('food.entry.optionsNamed', { name: entry.name })}
      editLabel={t('food.entry.editNamed', { name: entry.name })}
      deleteLabel={t('food.entry.deleteNamed', { name: entry.name })}
      onEdit={onEdit}
      remove={remove}
      confirm={{ title: t('food.entry.deleteTitle'), name: entry.name }}
      status={status}
      testIdPrefix="food"
    />
  )
}
