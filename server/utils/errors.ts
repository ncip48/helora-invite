/** Error terkontrol — pesan aman ditampilkan ke client. Detail internal tidak pernah ikut. */
export const httpError = (statusCode: number, message: string) =>
  createError({ statusCode, statusMessage: message, message })

export const unauthorized = () => httpError(401, 'Silakan masuk terlebih dahulu.')
export const forbidden = () => httpError(403, 'Anda tidak memiliki akses.')
export const notFound = (what = 'Data') => httpError(404, `${what} tidak ditemukan.`)
