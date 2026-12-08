import sharp from 'sharp'

export interface ProcessedImage { buffer: Buffer; width: number; height: number; sizeBytes: number; mimeType: 'image/webp' }
const ALLOWED = new Set(['jpeg', 'png', 'webp'])

/**
 * Validasi sesungguhnya (decode, bukan percaya ekstensi/MIME dari client), lalu optimasi:
 * putar sesuai EXIF, buang metadata (termasuk GPS), perkecil, dan konversi ke WebP.
 * SVG/GIF/format lain ditolak.
 */
export async function processImage(input: Buffer, opts: { max: number; square?: boolean }): Promise<ProcessedImage> {
  try {
    const base = sharp(input, { limitInputPixels: 50_000_000, failOn: 'error' })
    const meta = await base.metadata()
    if (!meta.format || !ALLOWED.has(meta.format)) throw httpError(415, 'Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.')
    const resized = base.rotate().resize({
      width: opts.max, height: opts.max, fit: opts.square ? 'cover' : 'inside', withoutEnlargement: !opts.square
    })
    const { data, info } = await resized.webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
    return { buffer: data, width: info.width, height: info.height, sizeBytes: data.length, mimeType: 'image/webp' }
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode) throw e
    throw httpError(422, 'File bukan gambar yang valid.')
  }
}
