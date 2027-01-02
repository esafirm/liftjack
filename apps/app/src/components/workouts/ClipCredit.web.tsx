import { useTranslation } from '@liftjack/shared'
import { creditOf } from '../../lib/clips'
import { AppText } from '../ui'

// The licenses ask for the author, the source, the license and what was changed, where the clip is.
// The drawn clips ask for nothing.
export function ClipCredit({ slug, className }: { slug?: string; className?: string }) {
  const { t } = useTranslation()
  const credit = creditOf(slug)
  if (!credit) return null
  const { href, ...names } = credit
  const link = { href, hrefAttrs: { target: 'blank', rel: 'noreferrer license' } } as object
  return <AppText variant="caption" color="muted" className={`min-h-11 ${className ?? ''}`} {...link}>{t('clip.credit', names)}</AppText>
}
