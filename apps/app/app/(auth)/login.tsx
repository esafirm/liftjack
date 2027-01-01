import { registrationOpen, useTranslation } from '@liftjack/shared'
import { AuthScreen } from '../../src/components/auth/AuthScreen'
import { GoogleButton } from '../../src/components/auth/GoogleButton'
import { AppText } from '../../src/components/ui'
import { useServerInfo } from '../../src/lib/liftjack'

export default function Login() {
  const { t } = useTranslation()
  const open = registrationOpen(useServerInfo())
  return (
    <AuthScreen bar="load" title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
      <GoogleButton to="signin" />
      {open ? null : <AppText variant="label" color="secondary">{t('auth.login.closed')}</AppText>}
    </AuthScreen>
  )
}
