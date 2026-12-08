/**
 * Proteksi CSRF untuk request mutasi: cookie SameSite=Lax + verifikasi Origin harus sama dengan host.
 * Request tanpa Origin (curl, server-to-server) tidak membawa cookie browser lintas-situs sehingga dibiarkan.
 */
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export default defineEventHandler((event) => {
  if (!MUTATING.has(event.method) || !event.path.startsWith('/api/')) return
  const origin = getHeader(event, 'origin')
  if (origin) {
    let host = ''
    try { host = new URL(origin).host } catch { /* origin tidak valid */ }
    if (host !== getRequestHost(event, { xForwardedHost: true })) throw httpError(403, 'Permintaan ditolak.')
  } else if (getHeader(event, 'sec-fetch-site') === 'cross-site') {
    throw httpError(403, 'Permintaan ditolak.')
  }
})
