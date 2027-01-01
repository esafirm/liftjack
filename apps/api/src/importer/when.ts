/** How a date such as 03/04/2026 or 03.04.2026 reads. */
export type DateOrder = 'dmy' | 'mdy'

/** A date as the file wrote it: its wall clock as if it were UTC, and its offset if it names one. */
export type When = { wall: number; offset?: number }

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const TIME = String.raw`(?<hour>\d{1,2}):(?<minute>\d\d)(?::(?<second>\d\d)(?:[.,]\d+)?)?(?: *(?<half>[AP]M))?`
const ISO = new RegExp(String.raw`^(?<year>\d{4})([-/])(?<month>\d\d)\2(?<day>\d\d)(?:(?: +|T)${TIME}(?: *(?<zone>Z|[+-]\d\d:?\d\d))?)?$`, 'i')
const DAY_FIRST_NAME = new RegExp(String.raw`^(?<day>\d{1,2}) +(?<name>[a-z]+) +(?<year>\d{4})(?:,? +${TIME})?$`, 'i')
const MONTH_FIRST_NAME = new RegExp(String.raw`^(?<name>[a-z]+) +(?<day>\d{1,2}), +(?<year>\d{4})(?:,? +${TIME})?$`, 'i')
const SHORT = new RegExp(String.raw`^(?<a>\d{1,2})([/.])(?<b>\d{1,2})\2(?<year>\d{4}|\d\d)(?:,? +${TIME})?$`, 'i')
const SHORT_HEAD = /^(\d{1,2})([/.])(\d{1,2})\2(?:\d{4}|\d\d)(?!\w)/

/** Minutes east of UTC of "+05:30", "-0500" or "Z". */
export function parseOffset(s: string): number | undefined {
  if (s === 'Z') return 0
  const m = /^([+-])(\d\d):?(\d\d)$/.exec(s)
  if (!m || Number(m[2]) > 14 || Number(m[3]) > 59) return
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]))
}

function monthOf(name: string): number {
  const s = name.toLowerCase()
  return MONTHS.findIndex((m) => m === s || m.slice(0, 3) === s) + 1
}

/** Reads a date. `order` is for the ones written as two numbers and a year, month first without one. */
export function parseWhen(s: string, order?: DateOrder): When | undefined {
  const g = (ISO.exec(s) ?? SHORT.exec(s) ?? DAY_FIRST_NAME.exec(s) ?? MONTH_FIRST_NAME.exec(s))?.groups
  if (!g) return
  const [first, second] = order === 'dmy' ? [g.b, g.a] : [g.a, g.b]
  const month = g.name ? monthOf(g.name) : Number(g.month ?? first)
  const day = Number(g.day ?? second)
  let year = Number(g.year)
  if (g.year!.length === 2) year += year < 69 ? 2000 : 1900
  let hour = Number(g.hour ?? 0)
  if (g.half) {
    if (hour > 12) return
    hour = (hour % 12) + (g.half.toUpperCase() === 'PM' ? 12 : 0)
  }
  const minute = Number(g.minute ?? 0), second_ = Number(g.second ?? 0)
  const offset = g.zone ? parseOffset(g.zone.toUpperCase()) : undefined
  if (hour > 23 || minute > 59 || second_ > 59 || (g.zone && offset === undefined)) return
  const wall = Date.UTC(year, month - 1, day, hour, minute, second_)
  const at = new Date(wall)
  // 30 February would roll into March.
  if (at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return
  return { wall, offset }
}

/**
 * What the dates of a whole file say about their order: a first number over 12 is a day, and so is a
 * second one. `either` is set when there are such dates and all of them fit both orders.
 */
export class OrderSeen {
  private dayFirst = false
  private monthFirst = false
  private any = false
  add(date: string) {
    const m = SHORT_HEAD.exec(date)
    if (!m) return
    this.any = true
    this.dayFirst ||= Number(m[1]) > 12
    this.monthFirst ||= Number(m[3]) > 12
  }
  get conflict() {
    return this.dayFirst && this.monthFirst
  }
  get order(): DateOrder | undefined {
    return this.dayFirst ? 'dmy' : this.monthFirst ? 'mdy' : undefined
  }
  get either() {
    return this.any && !this.order
  }
}
