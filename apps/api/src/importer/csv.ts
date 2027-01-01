/** The text of an uploaded file, without its byte order mark. */
export function decode(data: Uint8Array): string {
  // Excel's "Unicode text" is UTF-16, its plain CSV the Windows code page.
  if (data[0] === 0xff && data[1] === 0xfe) return new TextDecoder('utf-16le').decode(data)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data)
  } catch {
    return new TextDecoder('windows-1252').decode(data)
  }
}

/** The delimiter that splits the header line into the most fields. */
export function delimiterOf(text: string): string {
  const header = /[^\r\n]+/.exec(text)?.[0] ?? ''
  const count = (d: string) => header.split(d).length
  return [',', ';', '\t'].reduce((best, d) => (count(d) > count(best) ? d : best))
}

const QUOTE = 34, LF = 10, CR = 13

/**
 * The records of a CSV, one at a time, so a large file never sits in memory as cells. Blank lines
 * are skipped, a quote inside a field that isn't escaped is kept as written, and a quoted field may
 * span lines.
 */
export function* records(text: string, delimiter: string): Generator<string[]> {
  const delim = delimiter.charCodeAt(0)
  const n = text.length
  /** The length of the line break at `i`, 0 when there is none. The end of the text is not one. */
  const lineBreak = (i: number) => {
    const c = text.charCodeAt(i)
    return c === LF ? 1 : c === CR && (i + 1 === n || text.charCodeAt(i + 1) === LF) ? 2 : 0
  }
  let p = 0
  while (p < n) {
    const blank = lineBreak(p)
    if (blank) {
      p += blank
      continue
    }
    const row: string[] = []
    for (;;) {
      if (text.charCodeAt(p) === QUOTE) {
        let value = ''
        p++
        for (;;) {
          const q = text.indexOf('"', p)
          if (q < 0) {
            value += text.slice(p)
            p = n
            break
          }
          value += text.slice(p, q)
          p = q + 1
          if (p >= n || text.charCodeAt(p) === delim || lineBreak(p)) break
          value += '"'
          if (text.charCodeAt(p) === QUOTE) p++
        }
        row.push(value.includes('\r') ? value.replaceAll('\r\n', '\n') : value)
      } else {
        const from = p
        while (p < n && text.charCodeAt(p) !== delim && !lineBreak(p)) p++
        row.push(text.slice(from, p))
      }
      if (p < n && text.charCodeAt(p) === delim) {
        p++
        continue
      }
      p += p < n ? lineBreak(p) : 0
      break
    }
    yield row
  }
}
