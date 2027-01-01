import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useAsyncAction, useTranslation, displayName, MAX_DISPLAY_NAME_LEN } from '@liftjack/shared'
import { FormField, FormPage, Muted, useDiscardGuard } from '../../../src/components/ui'
import { useAuthStore, useSettingsStore } from '../../../src/lib/liftjack'

// A save goes back to Settings, whose row already shows the new name.
function NameField({ value, onChange, onSubmit, placeholder }: { value: string; onChange: (v: string) => void; onSubmit: () => void; placeholder: string }) {
  const { t } = useTranslation()
  return (
    <View className="gap-2">
      {/* No visible label — the header says "Name" above — but it still needs an accessible
          one, or a screen reader announces only the email placeholder, as if that were the
          current value. */}
      <FormField
        accessibilityLabel={t('settings.account.name.label')}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        maxLength={MAX_DISPLAY_NAME_LEN}
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      <Muted>{t('settings.account.name.emptyHint')}</Muted>
    </View>
  )
}

export default function ChangeNameScreen() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const settings = useSettingsStore((s) => s.settings)
  const updateSettings = useSettingsStore((s) => s.update)

  const saved = settings.display_name ?? ''
  const [name, setName] = useState(saved)
  const changed = name.trim() !== saved
  const guard = useDiscardGuard(changed)

  // Trimmed before sending so the field agrees with what comes back — the server trims
  // too, and a field left holding "  Carter  " would show a value the record does not have.
  const save = useAsyncAction(async () => {
    await updateSettings({ display_name: name.trim() })
    guard.allowLeave()
    if (router.canGoBack()) router.back()
    else router.navigate('/settings')
  }, t('settings.account.name.saveFailedRetry'))

  return (
    <FormPage
      title={t('settings.account.name.title')}
      fallback="/settings"
      guard={guard}
      error={save.error}
      primary={{ label: t('common.save'), onPress: () => { void save.run() }, busy: save.busy, disabled: !changed }}
    >
      <NameField
        value={name}
        onChange={setName}
        placeholder={displayName('', user?.email)}
        onSubmit={() => { if (!save.busy && changed) void save.run() }}
      />
    </FormPage>
  )
}
