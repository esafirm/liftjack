import { View } from 'react-native'
import { router } from 'expo-router'
import { apiErrorCode, useTranslation } from '@liftjack/shared'
import { Alert, AppText } from '../ui'
import { GoogleButton } from '../auth/GoogleButton'
import { useGoogleOutcome } from '../../lib/google'

/** Deleting the account asks for a visit to Google a moment ago. Confirmed too long ago, it asks again. */
export async function googleGuard<T>(change: Promise<T>): Promise<T> {
  try {
    return await change
  } catch (err) {
    if (apiErrorCode(err) === 'GOOGLE_CONFIRM_REQUIRED') router.setParams({ google: 'expired' })
    throw err
  }
}

export function GoogleConfirm() {
  const { t } = useTranslation()
  const outcome = useGoogleOutcome()
  return (
    <View className="gap-4">
      <AppText variant="body">{t('settings.deleteAccount.confirmWithGoogle')}</AppText>
      {outcome && outcome !== 'ok' ? <Alert variant="error">{t(`settings.deleteAccount.google.${outcome}`)}</Alert> : null}
      <GoogleButton to="delete" />
    </View>
  )
}
