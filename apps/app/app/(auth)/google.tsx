import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { apiErrorCode, inviteRequired, termsLinks, uiMessage, useTranslation, type UiMessage } from '@lyftr/shared'
import { AuthScaffold } from '../../src/components/AuthScaffold'
import { AuthError, AuthLink, Footer, GradientButton, IconInput } from '../../src/components/authui'
import { ConsentCheckbox } from '../../src/components/auth/ConsentCheckbox'
import { GoogleButton } from '../../src/components/auth/GoogleSignIn'
import { useGoogleOutcome } from '../../src/lib/google'
import { refreshServerInfo, useAuthStore, useServerInfo } from '../../src/lib/lyftr'
import { useTheme } from '../../src/theme/useTheme'

// Where Google comes back to. Mostly a spinner: it asks the server to sign in the person Google
// named, and only what the server still wants is put to them. `connect` is the password of an account
// that already has the address, `join` what this server asks of a new account.
type Step = 'finishing' | 'connect' | 'join' | 'failed'

export default function GoogleReturnScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const outcome = useGoogleOutcome()
  const google = useAuthStore((s) => s.google)
  const info = useServerInfo()
  const terms = termsLinks(info)

  const [step, setStep] = useState<Step>(outcome === 'ok' ? 'finishing' : 'failed')
  const [asked, setAsked] = useState<unknown>(null)
  const [error, setError] = useState<UiMessage | null>(
    outcome === 'ok' ? null : { key: outcome === 'cancelled' ? 'auth.google.cancelled' : 'auth.google.failed' })
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [consent, setConsent] = useState(false)

  const finish = async () => {
    setBusy(true)
    setError(null)
    try {
      // The root layout moves on once the store says signed in.
      await google({
        ...(password && { password }), ...(inviteCode.trim() && { invite_code: inviteCode.trim() }), ...(consent && { consent }),
      })
    } catch (err) {
      const code = apiErrorCode(err)
      const next: Step = code === 'GOOGLE_ACCOUNT_EXISTS' ? 'connect'
        : code === 'INVITE_CODE_INVALID' || code === 'CONSENT_REQUIRED' ? 'join'
          : code === 'GOOGLE_SIGN_IN_EXPIRED' || step === 'finishing' ? 'failed'
            : step
      // The first time a step is asked for, its heading asks. Asked again, something was wrong.
      if (next === 'connect' && step !== 'connect') setAsked(err)
      if (next === step || next === 'failed') setError({ key: 'auth.google.failed', cause: err })
      // Its fields come from /info, which can be older than what the server asks for now.
      if (next === 'join') void refreshServerInfo()
      setStep(next)
    } finally {
      setBusy(false)
    }
  }

  const started = useRef(false)
  useEffect(() => {
    if (outcome !== 'ok' || started.current) return
    started.current = true
    void finish()
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome])

  const edit = <T,>(set: (v: T) => void) => (v: T) => { setError(null); set(v) }
  const message = error ? <AuthError message={uiMessage(error)} /> : null
  const back = <Footer><AuthLink href="/login">{t('auth.register.backToSignIn')}</AuthLink></Footer>

  if (step === 'finishing') {
    return (
      <AuthScaffold heading={t('auth.login.submitting')} subtitle={t('auth.google.finishing')}>
        <View style={{ marginTop: 40, alignItems: 'center' }}><ActivityIndicator color={colors.txPrimary} /></View>
      </AuthScaffold>
    )
  }

  if (step === 'connect') {
    const submit = () => {
      if (password) void finish()
      else setError({ key: 'auth.validation.passwordRequired' })
    }
    return (
      <AuthScaffold heading={t('auth.google.connectHeading')} subtitle={uiMessage({ key: 'auth.google.failed', cause: asked })}>
        <IconInput
          id="google-password"
          label={t('auth.field.password')}
          icon="lock"
          password
          value={password}
          onChangeText={edit(setPassword)}
          autoComplete="current-password"
          placeholder="••••••••"
          onSubmitEditing={submit}
        />
        {message}
        <GradientButton title={t('auth.google.connectSubmit')} onPress={submit} loading={busy} />
        {back}
      </AuthScaffold>
    )
  }

  if (step === 'join') {
    return (
      <AuthScaffold heading={t('auth.register.heading')} subtitle={t('auth.google.joinSubtitle')}>
        {inviteRequired(info) ? (
          <IconInput id="google-invite" label={t('auth.field.inviteCode')} icon="key" value={inviteCode} onChangeText={edit(setInviteCode)} autoComplete="off" />
        ) : null}
        {terms ? <ConsentCheckbox terms={terms} checked={consent} onChange={edit(setConsent)} /> : null}
        {message}
        <GradientButton title={t('auth.register.submit')} onPress={() => { void finish() }} loading={busy} />
        {back}
      </AuthScaffold>
    )
  }

  return (
    <AuthScaffold heading={t('auth.google.failedHeading')} subtitle={t('auth.google.failedSubtitle')}>
      {message}
      <View style={{ marginTop: 26 }}><GoogleButton to="signin" /></View>
      {back}
    </AuthScaffold>
  )
}
