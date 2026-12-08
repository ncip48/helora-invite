export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp'
const MAX_BYTES = 10 * 1024 * 1024

/** Validasi cepat di client (UX saja — server memvalidasi ulang dengan decode gambar). */
export function checkImageFile(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return `${file.name}: gunakan JPG, PNG, atau WebP.`
  if (file.size > MAX_BYTES) return `${file.name}: maksimal 10 MB.`
  return null
}

export function imageForm(file: File, fields: Record<string, string> = {}) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) fd.append(k, v)
  fd.append('file', file)
  return fd
}
