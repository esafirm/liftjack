import { View } from 'react-native'
import { router } from 'expo-router'
import { apiErrorCode, useTranslation } from '@lyftr/shared'
import { Alert, AppText } from '../ui'
import { GoogleButton } from '../auth/GoogleSignIn'
import { useGoogleOffered, useGoogleOutcome, type GoogleReturn } from '../../lib/google'
import { useAuthStore } from '../../lib/lyftr'

/**
 * For an account made with Google that has no password: a fresh visit to Google stands in for the
 * password a change to the account asks for. `needed` says the account is one, `done` that it may go on.
 */
export function useGoogleConfirm() {
  const needed = useAuthStore((s) => s.user?.has_password === false)
  const outcome = useGoogleOutcome()
  return {
    needed,
    outcome,
    done: needed && outcome === 'ok',
    /** Runs a change. Confirmed too long ago, it asks for Google again. */
    guard: async <T,>(change: Promise<T>): Promise<T> => {
      try {
        return await change
      } catch (err) {
        if (apiErrorCode(err) === 'GOOGLE_CONFIRM_REQUIRED') router.setParams({ google: 'expired' })
        throw err
      }
    },
  }
}

export function GoogleConfirm({ to }: { to: GoogleReturn }) {
  const { t } = useTranslation()
  const outcome = useGoogleOutcome()
  // The phone apps, and this page while it is pointed at another server.
  if (!useGoogleOffered()) return <AppText variant="body">{t('settings.account.google.webOnly')}</AppText>
  return (
    <View className="gap-4">
      <AppText variant="body">{t('settings.account.google.confirm')}</AppText>
      {outcome && outcome !== 'ok' ? <Alert variant="error">{t(`settings.account.google.${outcome}`)}</Alert> : null}
      <GoogleButton to={to} />
    </View>
  )
}
