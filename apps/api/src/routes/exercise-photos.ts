import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { signedIn } from '../middleware.ts'
import { ownExercise } from '../stores/custom-exercises.ts'
import { getExercise, normalizeLocale } from '../stores/exercises.ts'
import { clearPhoto, getPhoto, setPhoto } from '../stores/photos.ts'
import { idOf } from '../validate.ts'

/** A photo is its owner's alone. The app fetches it with the token, never by a bare address. */
export function exercisePhotosRoutes(api: App, ctx: Ctx) {
  const path = '/exercises/:id/photo'
  api.use(path, signedIn(ctx))

  api.put(path, async (c) => {
    const id = idOf(c, 'id', 'INVALID_EXERCISE_ID')
    const uid = c.get('uid')
    // First, so a catalog exercise is a 403 and another user's a 404 whatever was sent.
    ownExercise(ctx, uid, id)
    const form = await c.req.formData().catch(() => undefined)
    const file = form?.get('photo')
    // The part's own type and name are ignored: the bytes say what it is.
    if (!file || typeof file === 'string') throw new ApiError('PHOTO_INVALID')
    setPhoto(ctx, uid, id, new Uint8Array(await file.arrayBuffer()))
    return c.json({ data: getExercise(ctx, uid, id, normalizeLocale(c.req.query('locale'))) })
  })

  api.delete(path, (c) => {
    const id = idOf(c, 'id', 'INVALID_EXERCISE_ID')
    clearPhoto(ctx, c.get('uid'), id)
    return c.json({ data: getExercise(ctx, c.get('uid'), id, normalizeLocale(c.req.query('locale'))) })
  })

  api.get(path, (c) => {
    const photo = getPhoto(ctx, c.get('uid'), idOf(c, 'id', 'INVALID_EXERCISE_ID'))
    return c.body(photo.data as Uint8Array<ArrayBuffer>, 200, {
      'Content-Type': photo.type,
      'X-Content-Type-Options': 'nosniff',
      // For good only under the id of this picture: an old one must not stick to the new.
      'Cache-Control': c.req.query('v') === photo.id ? 'private, max-age=31536000, immutable' : 'private, no-cache',
    })
  })
}
