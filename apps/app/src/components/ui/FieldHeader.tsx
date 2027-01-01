import { Platform, View } from 'react-native'
import { useTranslation } from '@liftjack/shared'
import { SR_ONLY } from './interaction'
import { AppText, Label } from './Typography'

// A required field's "*". The star itself is decorative to assistive tech (W3C H90): it is never
// read as "star". The field's required state is said once, as "required": by the header here
// (hidden text on web, the label on native), or on web by the input's aria-required instead,
// when `input` says the field below carries WEB_REQUIRED, so it is not said twice.
export function RequiredMark({ input = false }: { input?: boolean }) {
  const { t } = useTranslation()
  if (Platform.OS === 'web') {
    return (
      <>
        <AppText variant="label" color="muted" aria-hidden>*</AppText>
        {input ? null : <AppText style={SR_ONLY}>{t('common.required')}</AppText>}
      </>
    )
  }
  return <AppText variant="label" color="muted" accessibilityLabel={t('common.required')}>*</AppText>
}

// The heading over a form field: the label, a "*" when it is required, and an
// optional hint ("One step per line"). Unmarked means optional; nothing says so in words.
// `required`: the header says "required" (a group of choices, a list). `requiredInput`: the text
// field below has WEB_REQUIRED, which says it on web, so there the star is all the header adds.
export function FieldHeader({ hint, ...title }: FieldTitleProps & { hint?: string }) {
  return (
    <View className="mb-2.5 flex-row items-center gap-2">
      <FieldTitle {...title} />
      {hint ? <AppText variant="caption" color="muted">{hint}</AppText> : null}
    </View>
  )
}

type FieldTitleProps = { label: string; required?: boolean; requiredInput?: boolean }

// FieldHeader's label + star alone, for a header row that also carries controls (the
// workout form's Exercises with Reorder and Add). Place it in a `flex-row items-center gap-2` row.
export function FieldTitle({ label, required, requiredInput }: FieldTitleProps) {
  return (
    <View className="flex-row items-center gap-0.5">
      <Label>{label}</Label>
      {required || requiredInput ? <RequiredMark input={!!requiredInput} /> : null}
    </View>
  )
}
