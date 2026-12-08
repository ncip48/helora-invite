import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

/**
 * Abstraksi object storage. Database hanya menyimpan KEY; URL dihitung saat dibaca
 * sehingga pindah driver (local → S3/CDN) tidak membuat data basi.
 */
export interface StorageDriver {
  put(key: string, body: Buffer, contentType: string): Promise<void>
  get(key: string): Promise<Buffer>
  delete(keys: string[]): Promise<void>
  url(key: string): string
}

const KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9/_.-]{0,200}$/
export const isSafeKey = (key: string) => KEY_PATTERN.test(key) && !key.includes('..') && !key.includes('//')

class LocalDriver implements StorageDriver {
  private root: string
  constructor(dir: string) { this.root = resolve(dir) }
  private path(key: string) {
    if (!isSafeKey(key)) throw new Error('Storage key tidak valid.')
    const full = resolve(this.root, key)
    if (!full.startsWith(this.root + sep)) throw new Error('Storage key tidak valid.')
    return full
  }
  async put(key: string, body: Buffer) { const p = this.path(key); await mkdir(dirname(p), { recursive: true }); await writeFile(p, body) }
  async get(key: string) { return readFile(this.path(key)) }
  async delete(keys: string[]) { await Promise.all(keys.map((k) => rm(this.path(k), { force: true }))) }
  url(key: string) { return `/media/${key}` }
}

class S3Driver implements StorageDriver {
  private clientPromise?: Promise<import('@aws-sdk/client-s3').S3Client>
  constructor(private cfg: { endpoint: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string; publicUrl: string; forcePathStyle: boolean }) {}
  private async sdk() {
    const mod = await import('@aws-sdk/client-s3')
    this.clientPromise ??= Promise.resolve(new mod.S3Client({
      region: this.cfg.region, endpoint: this.cfg.endpoint || undefined, forcePathStyle: this.cfg.forcePathStyle,
      credentials: { accessKeyId: this.cfg.accessKeyId, secretAccessKey: this.cfg.secretAccessKey }
    }))
    return { mod, client: await this.clientPromise }
  }
  async put(key: string, body: Buffer, contentType: string) {
    const { mod, client } = await this.sdk()
    await client.send(new mod.PutObjectCommand({ Bucket: this.cfg.bucket, Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable' }))
  }
  async get(key: string) {
    const { mod, client } = await this.sdk()
    const res = await client.send(new mod.GetObjectCommand({ Bucket: this.cfg.bucket, Key: key }))
    return Buffer.from(await res.Body!.transformToByteArray())
  }
  async delete(keys: string[]) {
    if (!keys.length) return
    const { mod, client } = await this.sdk()
    for (let i = 0; i < keys.length; i += 1000) {
      await client.send(new mod.DeleteObjectsCommand({ Bucket: this.cfg.bucket, Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true } }))
    }
  }
  url(key: string) { return `${this.cfg.publicUrl.replace(/\/$/, '')}/${key}` }
}

let instance: StorageDriver | undefined
export function mediaStorage(): StorageDriver {
  if (instance) return instance
  const c = useRuntimeConfig()
  if (c.storageDriver === 's3') {
    if (!c.s3Bucket || !c.s3AccessKeyId || !c.s3SecretAccessKey || !c.s3PublicUrl) throw new Error('Konfigurasi S3 belum lengkap (lihat .env.example).')
    instance = new S3Driver({ endpoint: c.s3Endpoint, region: c.s3Region || 'auto', bucket: c.s3Bucket, accessKeyId: c.s3AccessKeyId, secretAccessKey: c.s3SecretAccessKey, publicUrl: c.s3PublicUrl, forcePathStyle: c.s3ForcePathStyle === 'true' })
  } else {
    instance = new LocalDriver(c.storageLocalDir || '.data/uploads')
  }
  return instance
}

/** Key acak (tidak bisa ditebak) di bawah folder undangan. */
export const newMediaKey = (invitationId: string, folder: string) => `invitations/${invitationId}/${folder}/${randomBytes(12).toString('hex')}.webp`

/** Key aset latar template (admin). */
export const newTemplateAssetKey = (templateId: string) => `templates/${templateId}/bg/${randomBytes(12).toString('hex')}.webp`

/** Hapus objek tanpa menggagalkan operasi utama (best-effort). */
export async function deleteMediaQuietly(keys: Array<string | null | undefined>) {
  const list = keys.filter((k): k is string => !!k)
  if (!list.length) return
  try { await mediaStorage().delete(list) } catch (e) { console.error('[storage] gagal menghapus objek:', (e as Error).message) }
}
export const mediaUrl = (key: string | null | undefined) => (key ? mediaStorage().url(key) : null)
