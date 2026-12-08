import { collectAssetKeys, collectOrnamentKeys, type RenderConfig, type TemplateConfig } from '#shared/templates/registry'
import { isBuiltinOrnament } from '#shared/ornaments/library'
import { mediaUrl } from '../../utils/storage'
import { getCustomDefs } from '../ornaments/ornament.service'

/** Tambahkan peta key-aset → URL dan definisi ornamen kustom (dihitung saat ini; tidak disimpan di config template). */
export async function hydrateConfig(config: TemplateConfig): Promise<RenderConfig> {
  const out: RenderConfig = { ...config }
  const keys = collectAssetKeys(config)
  if (keys.length) out.assets = Object.fromEntries(keys.map((k) => [k, mediaUrl(k)!]))
  const custom = collectOrnamentKeys(config).filter((k) => !isBuiltinOrnament(k))
  if (custom.length) out.customOrnaments = await getCustomDefs(custom)
  return out
}
