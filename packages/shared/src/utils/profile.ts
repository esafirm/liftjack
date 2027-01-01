import { i18n } from '../i18n'

// The server counts runes and these fields UTF-16 units, so the field stops earlier, never later.
export const MAX_DISPLAY_NAME_LEN = 60

// What to call the person on screen: their chosen name, else the local part of their
// email, else a word that still reads as a sentence.
export function displayName(name?: string, email?: string): string {
  const given = (name ?? '').trim()
  if (given) return given
  const local = (email ?? '').split('@')[0].trim()
  return local || i18n.t('common.anonymousName')
}

// The avatar letter, from the name as shown. Spread, not charAt(0): a name can begin with an emoji.
export function nameInitial(name: string): string {
  return ([...name][0] ?? '').toUpperCase()
}
