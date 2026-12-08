import { rsvpSubmitSchema } from '#shared/schemas/guest'
import { submitRsvp } from '../../../../modules/rsvp/rsvp.service'

/** Publik, tanpa login. Lapisan: rate limit → validasi → honeypot → hanya undangan PUBLISHED. */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')!
  rateLimit(event, 'public-rsvp', { max: 8, windowMs: 10 * 60_000 }, slug)
  const input = await parseBody(event, rsvpSubmitSchema)
  if (input.website) return { ok: true } // bot mengisi honeypot: pura-pura sukses, tidak menyimpan apa pun
  await submitRsvp(slug, input)
  setResponseStatus(event, 201)
  return { ok: true }
})
