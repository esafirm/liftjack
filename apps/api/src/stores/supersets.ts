/** A superset is a run of rows with one label, 1..n within its workout or program day. */
export type Group = number | null | undefined

/** Whether every label is one unbroken run of rows. */
export function supersetsContiguous(groups: readonly Group[]): boolean {
  const closed = new Set<number>()
  let current: number | undefined
  for (const g of groups) {
    const next = g ?? undefined
    if (next === current) continue
    if (current !== undefined) closed.add(current)
    if (next !== undefined && closed.has(next)) return false
    current = next
  }
  return true
}

/** Drops groups of one and numbers the rest 1..n in row order. */
export function normaliseSupersets(groups: readonly Group[]): (number | null)[] {
  const size = new Map<number, number>()
  for (const g of groups) if (g != null) size.set(g, (size.get(g) ?? 0) + 1)
  const numbered = new Map<number, number>()
  return groups.map((g) => {
    if (g == null || size.get(g)! < 2) return null
    if (!numbered.has(g)) numbered.set(g, numbered.size + 1)
    return numbered.get(g)!
  })
}

/** Names each row by its exercise and which time that exercise comes up. */
function occurrences(ids: readonly number[]): string[] {
  const seen = new Map<number, number>()
  return ids.map((id) => {
    const n = seen.get(id) ?? 0
    seen.set(id, n + 1)
    return `${id}:${n}`
  })
}

/**
 * The labels an edit keeps when it comes from a client too old to send any, which would otherwise
 * unlink every superset. Nothing is kept when the edit's order breaks a group apart: that client
 * can't show supersets, so failing its save would be worse.
 */
export function carrySupersets(stored: readonly { exercise_id: number; superset_group: Group }[], ids: readonly number[]): Group[] {
  const names = occurrences(stored.map((s) => s.exercise_id))
  const held = new Map(stored.map((s, i) => [names[i]!, s.superset_group]))
  const carried = occurrences(ids).map((name) => held.get(name) ?? null)
  return supersetsContiguous(carried) ? carried : ids.map(() => null)
}

/** Whether a body has exercises and none of them mentions superset_group, not even as null. */
export function supersetsOmitted(body: unknown): boolean {
  const { exercises, days } = body as { exercises?: object[]; days?: { exercises?: object[] }[] }
  const rows = [...(exercises ?? []), ...(days ?? []).flatMap((d) => d?.exercises ?? [])]
  return rows.length > 0 && !rows.some((r) => r && Object.hasOwn(r, 'superset_group'))
}
