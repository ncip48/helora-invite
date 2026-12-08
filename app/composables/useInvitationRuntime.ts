import { toInstant } from '#shared/utils/datetime'
import { configToCssVars, googleFontsHref, type RenderConfig, type SectionId } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

export interface RuntimeProps { data: InvitationRenderData; config: RenderConfig; preview?: boolean }

/** Logika yang dipakai bersama semua template: gerbang "Buka Undangan", countdown, tema, musik. */
export function useInvitationRuntime(props: RuntimeProps) {
  const opened = ref(!!props.preview) // preview langsung terbuka
  watch(() => props.preview, (v) => { if (v) opened.value = true })

  const music = ref<{ start: () => void } | null>(null)
  const cssVars = computed(() => configToCssVars(props.config))
  useHead({ link: [{ rel: 'stylesheet', href: computed(() => googleFontsHref(props.config)) }] })

  const coverUrl = computed(() => props.data.gallery.find((g) => g.isCover)?.url ?? props.data.gallery[0]?.url ?? null)
  const firstEvent = computed(() => props.data.events[0] ?? null)
  const target = computed(() => (firstEvent.value ? toInstant(firstEvent.value.date, firstEvent.value.startTime, firstEvent.value.timezone) : null))
  const on = (s: SectionId) => props.config.sections[s]

  /** Dipanggil dari klik tombol → memenuhi syarat gesture pengguna agar browser mengizinkan audio. */
  function open() {
    opened.value = true
    if (props.data.music?.autoplay) music.value?.start()
  }
  return { opened, music, cssVars, coverUrl, firstEvent, target, on, open }
}
