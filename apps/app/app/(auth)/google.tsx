import { useEffect, useRef, useState } from 'react'
import { uiMessage, useTranslation, type UiMessage } from '@liftjack/shared'
import { AuthScreen } from '../../src/components/auth/AuthScreen'
import { GoogleButton } from '../../src/components/auth/GoogleButton'
import { Alert } from '../../src/components/ui'
import { useGoogleOutcome } from '../../src/lib/google'
import { useAuthStore } from '../../src/lib/liftjack'

// Where Google comes back to. It signs in the person Google named, and the root layout moves on once
// the store says so.
export default function GoogleReturnScreen() {
  const { t } = useTranslation()
  const outcome = useGoogleOutcome()
  const google = useAuthStore((s) => s.google)
  const [failure, setFailure] = useState<UiMessage | null>(
    outcome === 'ok' ? null : { key: outcome === 'cancelled' ? 'auth.google.cancelled' : 'auth.google.failed' })

  const started = useRef(false)
  useEffect(() => {
    if (outcome !== 'ok' || started.current) return
    started.current = true
    google().catch((cause: unknown) => setFailure({ key: 'auth.google.failed', cause }))
  }, [google, outcome])

  if (!failure) return <AuthScreen bar="rep" title={t('auth.google.finishingTitle')} subtitle={t('auth.google.finishing')} />
  return (
    <AuthScreen bar="none" title={t('auth.google.failedTitle')} subtitle={t('auth.google.failedSubtitle')}>
      <Alert variant="error">{uiMessage(failure)}</Alert>
      <GoogleButton to="signin" />
    </AuthScreen>
  )
}
