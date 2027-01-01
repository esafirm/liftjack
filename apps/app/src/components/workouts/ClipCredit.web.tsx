import { useTranslation } from '@liftjack/shared'
import { CLIP_AUTHOR, isFilmed } from '../../lib/clips'
import { AppText } from '../ui'

// CC BY-SA 4.0 asks for the author, the source, the license and what was changed, where the clip is.
// The drawn clips ask for nothing.
const LICENSE = { href: 'https://creativecommons.org/licenses/by-sa/4.0/', hrefAttrs: { target: 'blank', rel: 'noreferrer license' } } as object

export function ClipCredit({ slug, className }: { slug?: string; className?: string }) {
  const { t } = useTranslation()
  if (!isFilmed(slug)) return null
  return <AppText variant="caption" color="muted" className={`min-h-11 ${className ?? ''}`} {...LICENSE}>{t('clip.credit', { author: CLIP_AUTHOR })}</AppText>
}
