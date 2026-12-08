import { collectAssetKeys, type RenderConfig, type TemplateConfig } from '#shared/templates/registry'
import { mediaUrl } from '../../utils/storage'

/** Tambahkan peta key-aset → URL (dihitung dari storage saat ini; tidak disimpan di config). */
export function hydrateConfig(config: TemplateConfig): RenderConfig {
  const keys = collectAssetKeys(config)
  if (!keys.length) return config
  return { ...config, assets: Object.fromEntries(keys.map((k) => [k, mediaUrl(k)!])) }
}
