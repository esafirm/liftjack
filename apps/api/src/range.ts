/**
 * The part of a file a player asks for. Safari on an iPhone plays a video only from a server that
 * answers ranges, and Cloudflare's static assets always send the whole file.
 */
export async function ranged(request: Request, file: Response): Promise<Response> {
  const headers = new Headers(file.headers)
  headers.set('accept-ranges', 'bytes')
  const whole = () => new Response(file.body, { status: file.status, headers })
  const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '') ?? []
  const known = request.headers.get('if-range')
  // A player that holds a part of an older file must get the new one in full.
  if (file.status !== 200 || request.method !== 'GET' || (!from && !to) || (known && known !== headers.get('etag'))) return whole()

  const bytes = await file.arrayBuffer()
  const size = bytes.byteLength
  const start = from ? Number(from) : Math.max(0, size - Number(to))
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  headers.delete('content-length')
  if (start > end) {
    headers.set('content-range', `bytes */${size}`)
    return new Response(null, { status: 416, headers })
  }
  headers.set('content-range', `bytes ${start}-${end}/${size}`)
  return new Response(bytes.slice(start, end + 1), { status: 206, headers })
}
