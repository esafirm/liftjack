/** Words as they are compared: `plain` without accents and case, `stems` without the plural too. */
type Words = { plain: string[]; stems: string[] }

const LETTERS: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' }
// Not \p{M}: the vowels of Hindi or Thai are marks too.
const ACCENTS = /[\u0300-\u036f]/g
// What a name can hold besides letters and digits that someone may look for.
const NOT_WORD = /[^\p{L}\p{N}\p{M}%_&+#]+/u

const stem = (w: string) => (/(ch|sh|ss|x)es$/.test(w) ? w.slice(0, -2) : w.length > 2 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)

function read(text: string): Words {
  const folded = text.toLowerCase().normalize('NFD').replace(ACCENTS, '').replace(/[ßæœøłđðþı]/g, (c) => LETTERS[c]!).replace(/['’]/g, '')
  const plain = folded.split(NOT_WORD).filter(Boolean)
  return { plain, stems: plain.map(stem) }
}

/** The names of the catalog hardly change, and a picker searches them at every key. */
const known = new Map<string, Words>()
function wordsOf(text: string): Words {
  let words = known.get(text)
  if (!words) {
    if (known.size >= 4000) known.clear()
    known.set(text, (words = read(text)))
  }
  return words
}

/** Whether `part` starts the words at `i`, going on over the spaces: "pushup" in "Push Up Hold". */
function startsAt(words: string[], i: number, part: string): boolean {
  let rest = part
  for (let at = i; at < words.length; at++) {
    const word = words[at]!
    if (rest === word) return true
    if (!rest.startsWith(word)) {
      // "ab" is no start of "a bench".
      return word.startsWith(rest) && (at === i || part.length > 3)
    }
    rest = rest.slice(word.length)
  }
  return false
}
const startsWord = (words: string[], part: string) => words.some((_, i) => startsAt(words, i, part))

/** Whether every word of the query is in the texts. Words that follow may be one there: "pull up" in "Pullups". */
function covered(query: string[], texts: string[][], isStem: boolean): boolean {
  const inText = (part: string) =>
    // A short stem ("abs" is "ab") inside a word would find every cable.
    texts.some((words) => startsWord(words, part) || ((!isStem || part.length > 2) && words.some((w) => w.includes(part))))
  const from = [...query.map(() => false), true]
  for (let i = query.length - 1; i >= 0; i--) {
    for (let to = i + 1; to <= query.length && !from[i]; to++) from[i] = from[to]! && inText(query.slice(i, to).join(''))
  }
  return from[0]!
}

/** 0 the name, 1 it starts with the query, 2 a word does, 3 the words are in it, undefined for no match. */
function tier(query: Words, name: Words): number | undefined {
  const forms = [[query.plain, name.plain], [query.stems, name.stems]] as const
  const any = (test: (q: string, words: string[]) => boolean) => forms.some(([q, words]) => test(q.join(''), words))
  if (any((q, words) => words.join('') === q)) return 0
  if (any((q, words) => startsAt(words, 0, q))) return 1
  if (any((q, words) => startsWord(words, q))) return 2
  return forms.some(([q, words], i) => covered(q, [words], i === 1)) ? 3 : undefined
}

export type Searchable = {
  /** The names it goes by, the one on screen first. */
  names: string[]
  /** What else finds it, after every match by name: its muscle and equipment. */
  also: string[]
}

/**
 * The items that match `query`, best first: the exact name, a name that starts with it, one with
 * a word that does, one that has its words, then those found with their muscle or equipment. Ties
 * go by name. Case, accents, spaces, hyphens and a plural s don't count.
 */
export function search<T>(query: string, items: readonly T[], describe: (item: T) => Searchable): T[] {
  // No name is longer, and the work grows with the words.
  const words = read(query.slice(0, 100))
  if (!words.plain.length) return []
  const found: { item: T; rank: number; name: string }[] = []
  for (const item of items) {
    const { names, also } = describe(item)
    const texts = [...names, ...also].map(wordsOf)
    let rank = Infinity
    names.forEach((_, i) => {
      const t = tier(words, texts[i]!)
      // The name on screen goes before another with as good a match.
      if (t !== undefined) rank = Math.min(rank, t * 2 + (i === 0 ? 0 : 1))
    })
    if (rank === Infinity && (covered(words.plain, texts.map((t) => t.plain), false) || covered(words.stems, texts.map((t) => t.stems), true))) rank = 8
    if (rank < Infinity) found.push({ item, rank, name: texts[0]!.plain.join(' ') })
  }
  return found.sort((a, b) => a.rank - b.rank || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)).map((f) => f.item)
}
