import { ALIASES } from './aliases.ts'

/** An exercise the user can log: a catalog row or one of their own that isn't archived. */
export type Candidate = { id: number; name: string; slug: string; equipment: string; custom: boolean }
/** `how` is custom (the user's own of that name), alias, exact or normalised. */
export type Match = { id: number; name: string; how: 'custom' | 'alias' | 'exact' | 'normalised' }
/** What a new exercise for an unmatched name starts from. The muscle is '' when nothing in the name says. */
export type Guess = { muscle_group: string; category: string; equipment: string }

/** "Bench Press (Barbell)", "bench-press  barbell" and "Bench press, Barbell" are one key. */
export const normKey = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{Nd}]+/gu, ' ').trim()

/** The equipment a name ends with in brackets: the catalog's slug, and the word it puts in front of a name. */
const EQUIPMENT = new Map<string, { slug: string; word: string }>([
  ['barbell', { slug: 'barbell', word: 'barbell' }],
  ['dumbbell', { slug: 'dumbbell', word: 'dumbbell' }],
  ['dumbbells', { slug: 'dumbbell', word: 'dumbbell' }],
  ['machine', { slug: 'machine', word: 'machine' }],
  ['cable', { slug: 'cable', word: 'cable' }],
  ['smith machine', { slug: 'machine', word: 'smith machine' }],
  ['kettlebell', { slug: 'kettlebells', word: 'kettlebell' }],
  ['band', { slug: 'bands', word: 'band' }],
  ['resistance band', { slug: 'bands', word: 'band' }],
  ['ez bar', { slug: 'e-z-curl-bar', word: 'ez bar' }],
  ['ez curl bar', { slug: 'e-z-curl-bar', word: 'ez bar' }],
  ['body weight', { slug: 'body-only', word: '' }],
  ['bodyweight', { slug: 'body-only', word: '' }],
  ['none', { slug: 'body-only', word: '' }],
  ['plate', { slug: 'other', word: '' }],
  ['trap bar', { slug: 'barbell', word: 'trap bar' }],
])

function splitEquipment(source: string): { base: string; hint: string } {
  const name = source.trim()
  const open = name.endsWith(')') ? name.lastIndexOf('(') : -1
  return open < 0 ? { base: name, hint: '' } : { base: name.slice(0, open).trim(), hint: normKey(name.slice(open + 1, -1)) }
}

const SLUG_OF = new Map(ALIASES.map(([name, slug]) => [normKey(name), slug]))

/** Finds the exercises one user can log by the names a file has for them. */
export class Matcher {
  private catalog = new Map<string, Candidate>()
  private customs = new Map<string, Candidate>()
  private bySlug = new Map<string, Candidate>()
  private all: { c: Candidate; words: string[] }[] = []

  constructor(candidates: readonly Candidate[]) {
    for (const c of candidates) {
      const key = normKey(c.name)
      if (c.custom) this.customs.set(key, c)
      else if (!this.catalog.has(key)) this.catalog.set(key, c)
      if (c.slug) this.bySlug.set(c.slug, c)
      this.all.push({ c, words: key.split(' ').filter(Boolean) })
    }
  }

  /**
   * The user's own exercise of that name first, so one made by an earlier import is used again, then
   * the alias table, then the catalog with the equipment in front of or behind the name.
   */
  find(source: string): Match | undefined {
    const key = normKey(source)
    if (!key) return
    const as = (c: Candidate | undefined, how: Match['how']) => c && { id: c.id, name: c.name, how }
    const custom = this.customs.get(key)
    if (custom) return as(custom, 'custom')
    const aliased = this.bySlug.get(SLUG_OF.get(key) ?? '')
    if (aliased) return as(aliased, normKey(aliased.name) === key ? 'exact' : 'alias')
    const exact = this.catalog.get(key)
    if (exact) return as(exact, 'exact')

    const { base, hint } = splitEquipment(source)
    if (!hint) return
    const baseKey = normKey(base)
    const word = EQUIPMENT.get(hint)?.word
    for (const w of new Set([hint, word || hint])) {
      const c = this.catalog.get(`${w} ${baseKey}`) ?? this.catalog.get(`${baseKey} ${w}`)
      if (c) return as(c, 'normalised')
    }
    // "(Bodyweight)" says nothing the catalog's name would.
    return word === '' ? as(this.catalog.get(baseKey), 'normalised') : undefined
  }

  /** Up to three exercises that share the most words with the name. */
  suggest(source: string): { id: number; name: string }[] {
    const { base, hint } = splitEquipment(source)
    const want = normKey(base).split(' ').filter(Boolean)
    const wanted = new Set(want)
    const slug = EQUIPMENT.get(hint)?.slug
    const hits: { c: Candidate; score: number }[] = []
    for (const { c, words } of this.all) {
      const common = words.filter((w) => wanted.has(w)).length
      if (!common) continue
      const score = common / (words.length + want.length - common) + (slug === c.equipment ? 0.15 : 0)
      if (score >= 0.3) hits.push({ c, score })
    }
    return hits
      .sort((a, b) => b.score - a.score || (a.c.name < b.c.name ? -1 : a.c.name > b.c.name ? 1 : 0))
      .slice(0, 3)
      .map(({ c }) => ({ id: c.id, name: c.name }))
  }
}

/** The first muscle one of whose words starts a word of the name. */
const MUSCLES: readonly (readonly [muscle: string, words: readonly string[]])[] = [
  ['chest', ['bench press', 'chest', 'pec', 'push up', 'pushup', 'fly', 'flye', 'crossover']],
  ['lats', ['pulldown', 'pull up', 'pullup', 'chin up', 'chinup', 'lat ']],
  ['middle-back', ['row']],
  ['quadriceps', ['squat', 'leg press', 'leg extension', 'lunge', 'step up', 'hack']],
  ['hamstrings', ['deadlift', 'leg curl', 'hamstring', 'good morning']],
  ['glutes', ['hip thrust', 'glute', 'bridge', 'kickback']],
  ['calves', ['calf']],
  ['biceps', ['curl']],
  ['triceps', ['tricep', 'pushdown', 'skull', 'dip', 'extension']],
  ['shoulders', ['shoulder', 'overhead press', 'lateral raise', 'front raise', 'rear delt', 'face pull', 'arnold', 'military']],
  ['traps', ['shrug', 'upright row']],
  ['abdominals', ['crunch', 'plank', 'sit up', 'situp', 'leg raise', 'ab ', 'twist', 'dead bug']],
  ['lower-back', ['back extension', 'hyperextension']],
  ['forearms', ['wrist', 'grip', 'farmer']],
]
const CARDIO = ['run', 'jog', 'treadmill', 'cycl', 'bike', 'row machine', 'rowing', 'elliptical', 'walk', 'swim', 'stair', 'jump rope', 'skipping', 'ski']

/** What a new exercise made from a source name starts from. */
export function guessNew(source: string): Guess {
  const { base, hint } = splitEquipment(source)
  const key = ` ${normKey(base)} `
  const has = (w: string) => key.includes(` ${w}`)
  const equipment = EQUIPMENT.get(hint)?.slug ?? 'body-only'
  if (CARDIO.some(has)) return { muscle_group: 'quadriceps', category: 'cardio', equipment: hint ? equipment : 'other' }
  return { muscle_group: MUSCLES.find(([, words]) => words.some(has))?.[0] ?? '', category: 'strength', equipment }
}
