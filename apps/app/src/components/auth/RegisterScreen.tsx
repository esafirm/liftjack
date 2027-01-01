import { useEffect, useState } from 'react'
import { Platform, Text, View } from 'react-native'
import { AuthScaffold } from '../AuthScaffold'
import { PasswordRule } from '../ui'
import { IconInput, GradientButton, AuthError, AuthLink, Footer } from '../authui'
import {
  apiErrorCode, inviteRequired, needsOwnServerUrl, registrationOpen, termsLinks, lengthRuleLabel, matchRuleLabel,
  newPasswordRules, uiMessage, useTranslation, type UiMessage,
} from '@lyftr/shared'
import { refreshServerInfo, useAuthStore, useServerInfo, useServerStore } from '../../lib/lyftr'
import { ConsentCheckbox } from './ConsentCheckbox'
import { GoogleSignIn } from './GoogleSignIn'
import { ServerChoice } from './ServerChoice'
import { useTheme } from '../../theme/useTheme'

// Same intent as the web's <input type=email required>: a lightweight shape check,
// not RFC validation — the server has the final say.
const EMAIL_RE = /^\S+@\S+\.\S+$/

export function RegisterScreen() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [consent, setConsent] = useState(false)
  // /info is cached per server URL and can be older than the server's settings. Refused for an
  // invite the form never asked for, the field is shown at once, without waiting on the re-probe
  // that follows, which may fail.
  const [inviteRefused, setInviteRefused] = useState(false)
  // Only the email check lands here now — the password rules render under their own
  // fields as the user types (see below), so this holds the one error that has nowhere
  // else to go, plus whatever the server says.
  const [localError, setLocalError] = useState<UiMessage | null>(null)
  const register = useAuthStore((s) => s.register)
  const loading = useAuthStore((s) => s.isLoading)
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)
  const { colors } = useTheme()
  const info = useServerInfo()

  const askInvite = inviteRequired(info) || inviteRefused
  const terms = termsLinks(info)

  // An invite code and an agreement belong to one server and to the documents it linked. When
  // the server changes on this screen, or its terms do, neither carries over: a box ticked for
  // other terms would send consent nobody gave to these.
  const serverUrl = useServerStore((s) => s.serverUrl)
  const urlStep = useServerStore(needsOwnServerUrl)
  const termsUrl = terms?.terms
  const privacyUrl = terms?.privacy
  useEffect(() => {
    setConsent(false)
  }, [serverUrl, termsUrl, privacyUrl])
  useEffect(() => {
    setInviteCode('')
    setInviteRefused(false)
  }, [serverUrl])

  const onChange = (setter: (t: string) => void) => (t: string) => {
    clearError()
    setLocalError(null)
    setter(t)
  }

  // Password rules come from @lyftr/shared, the same call web/src/pages/Register.tsx
  // makes. They used to be two hand-written checks per app, which is how the wording
  // drifted apart; now neither app can accept a password the other refuses.
  const rules = newPasswordRules({ password, confirm: passwordConfirm })
  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) { setLocalError({ key: 'auth.validation.emailInvalid' }); return }
    // Backstop — the button is disabled until the password rules pass; they show their own
    // state under the fields, so that button explains itself.
    if (!rules.ready) return
    // A missing invite code or agreement has no such line, and a dead button with no reason is
    // a dead end (and unreachable by a screen reader). The button stays live and says what is
    // missing, right above itself.
    if (askInvite && inviteCode.trim() === '') { setLocalError({ key: 'auth.validation.inviteRequired' }); return }
    if (terms && !consent) { setLocalError({ key: 'errors.api.codes.CONSENT_REQUIRED' }); return }
    setLocalError(null)
    try {
      await register(email.trim(), password, {
        inviteCode: askInvite ? inviteCode.trim() : undefined,
        consent: terms ? consent : undefined,
      })
    } catch (err) {
      const code = apiErrorCode(err)
      if (code === 'INVITE_CODE_INVALID' && !inviteRequired(info)) setInviteRefused(true)
      // The refusal is the truth and /info was out of date: ask again so the control, with its
      // real links, appears under the error. If the probe fails the sentence still stands.
      if ((code === 'CONSENT_REQUIRED' && !terms) || (code === 'INVITE_CODE_INVALID' && !inviteRequired(info))) {
        void refreshServerInfo()
      }
    }
  }

  const shownError = localError || error

  // A closed server explains itself instead of letting someone fill in three fields and
  // meet a 403 on submit. The server choice stays: they may just be pointed at the wrong server.
  // Until a server is saved, what /info says is the cloud's, not theirs: the URL step comes first.
  const closed = !urlStep && !registrationOpen(info)
  // A password typed for one server is not carried to another.
  const choice = <ServerChoice onChange={() => { clearError(); setLocalError(null); setPassword(''); setPasswordConfirm('') }} />
  const signInFooter = (
    <Footer>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <Text style={{ color: colors.txSecondary, fontFamily: 'Archivo_600SemiBold', fontSize: 14 }}>{t('auth.register.haveAccountShort')}</Text>
        <AuthLink href="/login">{t('auth.register.signInLink')}</AuthLink>
      </View>
    </Footer>
  )

  if (urlStep) {
    return (
      <AuthScaffold heading={t('auth.register.heading')} subtitle={t('auth.register.subtitleNative')}>
        {choice}
        {signInFooter}
      </AuthScaffold>
    )
  }

  if (closed) {
    return (
      <AuthScaffold heading={t('auth.register.closedHeading')} subtitle={t('auth.closed.notice')}>
        {choice}
        <Text
          style={{
            color: colors.txSecondary,
            fontFamily: 'Archivo_600SemiBold',
            fontSize: 14,
            lineHeight: 21,
            marginTop: 8,
          }}
        >
          {t('auth.register.closedBody')}
        </Text>
        <Footer>
          <AuthLink href="/login">{t('auth.register.backToSignIn')}</AuthLink>
        </Footer>
      </AuthScaffold>
    )
  }

  return (
    <AuthScaffold heading={t('auth.register.heading')} subtitle={t('auth.register.subtitleNative')}>
      {choice}
      <IconInput
        id="email"
        label={t('auth.field.email')}
        icon="mail"
        value={email}
        onChangeText={onChange(setEmail)}
        keyboardType="email-address"
        // Browser autofill tokens, as the Vite page had; native keeps its defaults.
        autoComplete={Platform.OS === 'web' ? 'email' : undefined}
        placeholder={t('auth.field.emailPlaceholder')}
      />
      <IconInput
        id="password"
        label={t('auth.field.password')}
        icon="lock"
        password
        value={password}
        onChangeText={onChange(setPassword)}
        autoComplete={Platform.OS === 'web' ? 'new-password' : undefined}
        placeholder="••••••••"
      />
      <View className="gap-1.5 mt-2">
        <PasswordRule state={rules.length}>{lengthRuleLabel(password)}</PasswordRule>
      </View>
      <IconInput
        id="password-confirm"
        label={t('auth.field.confirmPassword')}
        icon="lock"
        password
        value={passwordConfirm}
        onChangeText={onChange(setPasswordConfirm)}
        autoComplete={Platform.OS === 'web' ? 'new-password' : undefined}
        placeholder="••••••••"
        onSubmitEditing={askInvite || terms ? undefined : submit}
      />
      <View className="gap-1.5 mt-2">
        <PasswordRule state={rules.match}>{matchRuleLabel(rules.match)}</PasswordRule>
      </View>
      {askInvite ? (
        <IconInput
          id="invite-code"
          label={t('auth.field.inviteCode')}
          icon="key"
          value={inviteCode}
          onChangeText={onChange(setInviteCode)}
          autoComplete="off"
          // With an agreement still to tick, Done only puts the keyboard away, which uncovers it.
          returnKeyType={terms ? 'done' : 'go'}
          onSubmitEditing={terms ? undefined : submit}
        />
      ) : null}
      {terms ? <ConsentCheckbox terms={terms} checked={consent} onChange={(v) => { clearError(); setLocalError(null); setConsent(v) }} /> : null}
      {shownError ? <AuthError message={uiMessage(shownError)} /> : null}
      <GradientButton title={t('auth.register.submit')} onPress={submit} loading={loading} disabled={!rules.ready} />
      <GoogleSignIn />
      {signInFooter}
    </AuthScaffold>
  )
}
