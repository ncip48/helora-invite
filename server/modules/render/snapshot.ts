import { resolveConfig } from '#shared/templates/registry'
import { stableStringify } from '#shared/utils/stable'
import type { RenderPayload } from '#shared/types/render'

/** Aturan murni (tanpa I/O) untuk snapshot undangan tayang — mudah diuji. */
/** Bentuk yang disimpan sebagai snapshot: tanpa data tamu, status selalu PUBLISHED. */
export const toSnapshot = (p: RenderPayload): RenderPayload => ({ ...p, data: { ...p.data, status: 'PUBLISHED', guestName: null, guestToken: null } })

/** Apakah isi undangan saat ini berbeda dari snapshot yang sedang tayang? */
export function snapshotDiffers(snapshot: unknown, fresh: RenderPayload): boolean {
  const s = snapshot as RenderPayload
  const norm = (p: RenderPayload) => stableStringify({ renderer: p.renderer, config: resolveConfig(p.renderer, p.config), data: toSnapshot(p).data })
  return norm(s) !== norm(fresh)
}
