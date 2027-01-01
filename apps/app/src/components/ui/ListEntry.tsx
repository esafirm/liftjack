import { useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { part } from '../../lib/pageTransition'
import { ActionSheet } from './ActionSheet'
import { CardActions } from './CardActions'
import { ConfirmSheet, type ConfirmSheetProps } from './ConfirmSheet'
import { IconButton } from './IconButton'
import { Edit2, MoreVertical, Trash2 } from './icons'
import { PRESS } from './interaction'
import { LinkCard, LIST_ROW } from './LinkCard'
import { deleteAction, deleteConfirmProps, editAction } from './sheetActions'
import { AppText } from './Typography'
import { UploadStatusIcon, type UploadStatus } from './UploadStatusIcon'
import { useTranslation } from '@liftjack/shared'

interface Props {
  /** Where the row goes. `onPress` does the navigation; `href` is the link a browser shows. */
  href: string
  onPress: () => void
  /** What the link is called ("Push day"). */
  label: string
  title: string
  titleLines?: number
  /** Lines under the title; an empty one is left out. */
  lines: ReactNode[]
  /** Before the words: a picture of the exercise. */
  lead?: ReactNode
  /** A button of the row's own, before its menu (Start). */
  action?: ReactNode
  optionsLabel: string
  /** What the row's own Edit and Delete are called on a wide screen; without them it keeps its menu there. */
  editLabel?: string
  deleteLabel?: string
  onEdit: () => void
  /** A failed delete keeps its question open and says why. */
  remove: { busy: boolean; error: ConfirmSheetProps['error']; run: () => Promise<unknown>; reset: () => void }
  confirm: Parameters<typeof deleteConfirmProps>[0]
  /** An entry that is only on this device: the same row with an icon after its name. A tap or its
   *  menu opens its own actions, so the server's edit and delete are not offered. */
  status?: UploadStatus
  testIdPrefix?: string
}

// One thing in a list that opens, edits and deletes: a workout, a program, a weigh-in.
export function ListEntry({ href, onPress, label, title, titleLines = 1, lines, lead, action, optionsLabel, editLabel, deleteLabel, onEdit, remove, confirm, status, testIdPrefix }: Props) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const words = (
    <View className="min-w-0 flex-1">
      <View className="flex-row items-center gap-1.5">
        <AppText {...part('row-title')} variant="subheading" numberOfLines={titleLines} className="shrink" style={{ fontVariant: ['tabular-nums'] }}>{title}</AppText>
        {status ? <UploadStatusIcon kind={status.kind} testIdPrefix={testIdPrefix} /> : null}
      </View>
      {lines.map((line, i) => (typeof line === 'string' && line
        ? <AppText key={i} variant="caption" color="muted" numberOfLines={1} className="mt-0.5">{line}</AppText>
        : line || null))}
    </View>
  )
  const more = (press: () => void) => <IconButton icon={MoreVertical} label={optionsLabel} size="sm" onPress={press} disabled={remove.busy} />

  if (status) {
    // The row's tap is laid over it and its menu sits above as a sibling, as in LinkCard.
    return (
      <View className={LIST_ROW}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${status.label}`}
          onPress={status.onPress}
          style={StyleSheet.absoluteFill}
          className={`rounded-xl ${PRESS.row}`}
        />
        <View style={{ pointerEvents: 'none' }} className="min-w-0 flex-1 flex-row items-center gap-3">{lead}{words}</View>
        {more(status.onPress)}
      </View>
    )
  }

  const question = (
    <ConfirmSheet
      {...deleteConfirmProps(confirm)}
      open={confirming}
      busy={remove.busy}
      error={remove.error}
      onConfirm={() => { void remove.run() }}
      onCancel={() => { setConfirming(false); remove.reset() }}
    />
  )
  if (Platform.OS === 'web') {
    return (
      <View>
        <LinkCard
          href={href}
          onPress={onPress}
          label={label}
          actions={
            <>
              {action}
              <CardActions
                label={optionsLabel}
                disabled={remove.busy}
                items={[
                  { label: t('common.edit'), namedLabel: editLabel ?? t('common.edit'), icon: Edit2, onSelect: onEdit },
                  { label: t('common.delete'), namedLabel: deleteLabel ?? t('common.delete'), icon: Trash2, destructive: true, onSelect: () => setConfirming(true) },
                ]}
              />
            </>
          }
        >
          {lead}{words}
        </LinkCard>
        {question}
      </View>
    )
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className={PRESS.card}>
      <View className={LIST_ROW}>{lead}{words}{action}{more(() => setMenuOpen(true))}</View>
      <ActionSheet
        open={menuOpen}
        layout="row"
        onClose={() => setMenuOpen(false)}
        header={<View className="flex-row items-center gap-3">{lead}{words}</View>}
        actions={[editAction(onEdit), deleteAction(() => setConfirming(true))]}
      />
      {question}
    </Pressable>
  )
}
