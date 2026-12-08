import type { H3Event } from 'h3'

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

/** Membaca tepat satu file dari multipart (field "file") + field teks. Satu file per request membatasi memori. */
export async function readSingleFile(event: H3Event) {
  const length = Number(getHeader(event, 'content-length'))
  if (!Number.isFinite(length) || length <= 0) throw httpError(411, 'Ukuran permintaan tidak diketahui.')
  if (length > MAX_UPLOAD_BYTES + 512 * 1024) throw httpError(413, 'File terlalu besar (maksimal 10 MB).')
  const parts = await readMultipartFormData(event).catch(() => undefined)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file?.data.length) throw httpError(422, 'File belum dipilih.')
  if (file.data.length > MAX_UPLOAD_BYTES) throw httpError(413, 'File terlalu besar (maksimal 10 MB).')
  const fields = Object.fromEntries((parts ?? []).filter((p) => !p.filename && p.name).map((p) => [p.name!, p.data.toString('utf8')]))
  return { buffer: file.data, fields }
}
