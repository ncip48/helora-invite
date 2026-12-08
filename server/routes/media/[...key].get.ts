import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { isSafeKey } from '../../utils/storage'

/** Menyajikan file untuk driver "local" (development / single-server). Driver S3 memakai URL publiknya sendiri. */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (config.storageDriver === 's3') throw createError({ statusCode: 404 })
  const key = getRouterParam(event, 'key') ?? ''
  if (!isSafeKey(key) || !key.endsWith('.webp')) throw createError({ statusCode: 404 })
  const root = resolve(config.storageLocalDir || '.data/uploads')
  const full = resolve(root, key)
  if (!full.startsWith(root + sep)) throw createError({ statusCode: 404 })
  try {
    const data = await readFile(full)
    setHeaders(event, { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'" })
    return data
  } catch {
    throw createError({ statusCode: 404 })
  }
})
