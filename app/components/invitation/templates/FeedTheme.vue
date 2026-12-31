<script setup lang="ts">
import { CalendarDays, ChevronLeft, ChevronRight, Gem, Gift, Heart, Images, MapPin, MessageCircle, Music, Pause, Send, X } from 'lucide-vue-next'
import type { RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData, RenderPartner } from '#shared/types/render'
import { rsvpSubmitSchema, wishSubmitSchema } from '#shared/schemas/guest'
import { TIMEZONES } from '#shared/utils/datetime'

const props = defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean }>()
const runtime = useInvitationRuntime(props)
const { opened, coverUrl, firstEvent, target, on, open } = runtime

useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;800&display=swap' }] })

// Mempelai
const nick = (p: RenderPartner) => p.nickname || p.fullName.split(' ')[0] || ''
const groomNick = computed(() => nick(props.data.couple.groom))
const brideNick = computed(() => nick(props.data.couple.bride))
const people = computed(() => [{ p: props.data.couple.groom, child: 'Putra', side: 'kiri' }, { p: props.data.couple.bride, child: 'Putri', side: 'kanan' }])
const parents = (p: RenderPartner) => [p.fatherName, p.motherName].filter(Boolean).join(' & ')

// Tanggal & hitung mundur
const day = computed(() => firstEvent.value ? new Date(`${String(firstEvent.value.date).slice(0, 10)}T00:00:00Z`) : null)
const fmtDay = (o: Intl.DateTimeFormatOptions) => day.value ? new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }).format(day.value) : ''
const dotDate = computed(() => fmtDay({ day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '.'))
const now = ref<number | null>(null)
const parts = computed(() => {
    const ms = Math.max(0, target.value && now.value ? target.value.getTime() - now.value : 0)
    return ([['Hari', ms / 86_400_000], ['Jam', (ms / 3_600_000) % 24], ['Menit', (ms / 60_000) % 60], ['Detik', (ms / 1000) % 60]] as const)
        .map(([label, v]) => ({ label, value: String(Math.floor(v)).padStart(2, '0') }))
})
const tz = (v: string) => TIMEZONES.find(t => t.value === v)?.label ?? ''

// Slideshow
const photos = computed(() => [coverUrl.value, props.data.couple.groom.photoUrl, props.data.couple.bride.photoUrl].filter(Boolean) as string[])
const slide = ref(0)
const slidePaused = ref(false)
useIntervalFn(() => { now.value = Date.now() }, 1000)
useIntervalFn(() => { if (!slidePaused.value && photos.value.length) slide.value = (slide.value + 1) % photos.value.length }, 5000)

// Musik
const audio = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const usable = computed(() => !!props.data.music?.enabled && /^https:\/\//i.test(props.data.music.audioUrl ?? ''))
const play = async () => { try { await audio.value?.play() } catch { /* diblokir browser */ } }
const toggle = () => playing.value ? audio.value?.pause() : play()

// Buka undangan
const phase = ref<'cover' | 'opening' | 'open'>('cover')
const ready = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
function animate() {
    phase.value = 'opening'
    timer = setTimeout(() => { phase.value = 'open'; ready.value = true }, 500)
}
function buka() { animate(); open(); play() }
function replay() { window.scrollTo(0, 0); phase.value = 'cover'; timer = setTimeout(() => { animate(); play() }, 900) }
watch(opened, (v) => { if (v && phase.value === 'cover') { phase.value = 'open'; ready.value = true } }, { immediate: true })

// Animasi saat di-scroll
let io: IntersectionObserver | undefined
const observe = (el: Element) => {
    io ??= new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.05 })
    io.observe(el)
}
const vWatch = { mounted: observe, getSSRProps: () => ({}) }
const vReveal = { mounted: (el: Element) => { el.classList.add('reveal'); observe(el) }, getSSRProps: () => ({}) }

// Galeri
const dialog = ref<HTMLDialogElement | null>(null)
const current = ref(0)
const show = (i: number) => { current.value = (i + props.data.gallery.length) % props.data.gallery.length }
const zoom = (i: number) => { show(i); dialog.value?.showModal() }

// Amplop & bagikan
const toast = useToast()
async function copy(text: string, done = 'Nomor disalin.') {
    try { await navigator.clipboard.writeText(text); toast.show(done) } catch { toast.show(text, 6000) }
}

// RSVP & ucapan
interface Wish { id: string; name: string; message: string; createdAt: string }
const api = computed(() => `/api/public/invitations/${props.data.slug}`)
const wishes = ref<Wish[]>([])
const cursor = ref<string | null>(null)
async function load(more = false) {
    if (props.preview || !on('wishes')) return
    try {
        const r = await $fetch<{ items: Wish[]; nextCursor: string | null }>(`${api.value}/wishes`, { query: more && cursor.value ? { cursor: cursor.value } : {} })
        wishes.value = more ? [...wishes.value, ...r.items] : r.items
        cursor.value = r.nextCursor
    } catch { toast.show('Ucapan gagal dimuat.') }
}
const form = reactive({ name: props.data.guestName ?? '', status: '', guestCount: 1, message: '', website: '' })
const errors = ref<Record<string, string>>({})
const notice = ref('')
const pending = ref(false)
const rsvpSent = ref(false)
async function submit() {
    if (props.preview) return
    notice.value = ''; errors.value = {}
    const base = { name: form.name, website: form.website, guestToken: props.data.guestToken ?? undefined }
    const rsvp = on('rsvp') && !rsvpSent.value ? rsvpSubmitSchema.safeParse({ ...base, status: form.status, guestCount: form.guestCount }) : null
    const wish = on('wishes') && (form.message.trim() || !on('rsvp')) ? wishSubmitSchema.safeParse({ ...base, message: form.message }) : null
    for (const r of [rsvp, wish]) if (r && !r.success) Object.assign(errors.value, zodFieldErrors(r.error))
    if (Object.keys(errors.value).length) return
    pending.value = true
    try {
        if (rsvp?.success) { await $fetch(`${api.value}/rsvp`, { method: 'POST', body: rsvp.data }); rsvpSent.value = true }
        if (wish?.success) { await $fetch(`${api.value}/wishes`, { method: 'POST', body: wish.data }); form.message = ''; await load() }
        notice.value = 'Terima kasih, sudah kami terima.'
    } catch (e) {
        const a = apiError(e); errors.value = a.fieldErrors; notice.value = a.message
    } finally { pending.value = false }
}

onMounted(() => {
    now.value = Date.now()
    slidePaused.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // open() bawaan runtime memanggil music.start()
    if (runtime.music) (runtime.music as any).value = { start: play }
    load()
})
onBeforeUnmount(() => { clearTimeout(timer); io?.disconnect() })

// Suka (hanya di perangkat tamu)
const liked = reactive<Record<string, boolean>>({})
const handle = computed(() => `${groomNick.value}.${brideNick.value}`.toLowerCase().replace(/\s+/g, ''))
const menu = computed(() => [
    { id: 'mempelai', label: 'Mempelai', icon: Gem, show: true },
    { id: 'acara', label: 'Acara', icon: CalendarDays, show: !!props.data.events.length },
    { id: 'cerita', label: 'Cerita', icon: MessageCircle, show: on('story') && !!props.data.stories.length },
    { id: 'galeri', label: 'Galeri', icon: Images, show: on('gallery') && !!props.data.gallery.length },
    { id: 'hadiah', label: 'Hadiah', icon: Gift, show: on('gifts') && !!props.data.gifts.length },
    { id: 'rsvp', label: 'RSVP', icon: Send, show: on('rsvp') || on('wishes') }
].filter(m => m.show))

// Story
const storyEl = ref<HTMLDialogElement | null>(null)
const story = ref<{ title: string; images: string[] } | null>(null)
const step = ref(0)
const held = ref(false)
let downAt = 0
const albumUtama = computed(() => [coverUrl.value, ...(on('gallery') ? props.data.gallery.map(g => g.url) : [])].filter(Boolean) as string[])
function openStory(title: string, images: string[]) {
    if (!images.length) return
    story.value = { title, images }; step.value = 0; held.value = false
    storyEl.value?.showModal()
}
function closeStory() { storyEl.value?.close(); story.value = null }
function move(d: number) {
    const n = step.value + d
    if (!story.value || n >= story.value.images.length) return closeStory()
    step.value = Math.max(0, n)
}
const hold = () => { held.value = true; downAt = Date.now() }
const tap = (d: number) => { if (Date.now() - downAt < 250) move(d) }
</script>

<template>
    <div class="feed">
        <header v-if="phase !== 'open'" class="cover" :class="{ out: phase === 'opening' }">
            <div class="ring big"><img v-if="coverUrl" :src="coverUrl" alt="Foto mempelai"></div>
            <p class="muted">The Wedding of</p>
            <h1>{{ groomNick }} &amp; {{ brideNick }}</h1>
            <p>{{ fmtDay({ day: 'numeric', month: 'long', year: 'numeric' }) }}</p>
            <p class="muted gap">Kepada Yth.</p><strong>{{ data.guestName || 'Tamu Undangan' }}</strong>
            <button type="button" class="btn gap" @click="buka">Buka Undangan</button>
        </header>

        <main v-if="ready">
            <nav class="top"><b>{{ handle }}</b><a v-if="on('rsvp') || on('wishes')" href="#rsvp" aria-label="RSVP">
                    <Send :size="20" />
                </a></nav>

            <section class="profile">
                <button type="button" class="ring" aria-label="Lihat story mempelai"
                    @click="openStory(handle, albumUtama)"><img v-if="coverUrl" :src="coverUrl" alt=""></button>
                <div v-if="on('countdown')" class="stats" role="timer">
                    <div v-for="p in parts" :key="p.label"><b>{{ p.value }}</b><span>{{ p.label }}</span></div>
                </div>
            </section>
            <div class="bio">
                <b>{{ groomNick }} &amp; {{ brideNick }}</b>
                <p>{{ data.couple.quote || 'Pasangan menjadi tempat menemukan ketenteraman, dengan kasih dan rahmat Allah di antara keduanya.' }}
                </p>
                <span class="muted">QS. Ar-Rum : 21</span>
            </div>
            <div class="highlights"><a v-for="m in menu" :key="m.id" :href="`#${m.id}`"><span class="ring"><i>
                            <component :is="m.icon" :size="22" aria-hidden="true" />
                        </i></span>{{ m.label }}</a></div>

            <section id="mempelai">
                <p v-if="data.couple.introduction" class="pad">{{ data.couple.introduction }}</p>
                <article v-for="x in people" :key="x.child" class="post">
                    <div class="head"><button type="button" class="ring mini"
                            :aria-label="`Lihat story ${x.p.fullName}`"
                            @click="openStory(nick(x.p), x.p.photoUrl ? [x.p.photoUrl] : [])"><img v-if="x.p.photoUrl"
                                :src="x.p.photoUrl" alt=""></button><b>{{ x.p.fullName }}</b></div>
                    <div v-if="x.p.photoUrl" class="photo" @dblclick="liked[x.child] = true"><img :src="x.p.photoUrl"
                            :alt="x.p.fullName" loading="lazy"><span v-if="liked[x.child]" class="pop">
                            <Heart :size="100" fill="currentColor" />
                        </span></div>
                    <div class="pad">
                        <button type="button" class="like" :class="{ on: liked[x.child] }"
                            :aria-pressed="!!liked[x.child]" aria-label="Suka"
                            @click="liked[x.child] = !liked[x.child]">
                            <Heart :size="26" :fill="liked[x.child] ? 'currentColor' : 'none'" />
                        </button>
                        <p v-if="parents(x.p)"><b>{{ nick(x.p) }}</b> {{ x.child }}<template v-if="x.p.childOrder">
                                ke-{{ x.p.childOrder }}</template> dari {{ parents(x.p) }}</p>
                        <a v-if="x.p.instagram" class="link" :href="`https://instagram.com/${x.p.instagram}`"
                            target="_blank" rel="noopener noreferrer">@{{ x.p.instagram }}</a>
                    </div>
                </article>
            </section>

            <section v-if="data.events.length" id="acara" class="block">
                <h2>Acara</h2>
                <article v-for="e in data.events" :key="e.id" class="card">
                    <h3>{{ e.name }}</h3>
                    <p>{{ formatDateId(e.date) }} · {{ e.startTime }}<template
                            v-if="e.endTime">–{{ e.endTime }}</template> {{ tz(e.timezone) }}</p>
                    <p><b class="place">
                            <MapPin :size="16" /> {{ e.venueName }}
                        </b></p>
                    <p class="muted">{{ e.address }}</p>
                    <p v-if="e.description">{{ e.description }}</p>
                    <a v-if="safeHttpUrl(e.mapsUrl)" class="btn" :href="safeHttpUrl(e.mapsUrl)!" target="_blank"
                        rel="noopener noreferrer">Lihat lokasi</a>
                </article>
            </section>

            <section v-if="on('story') && data.stories.length" id="cerita" class="block">
                <h2>Cerita kami</h2>
                <article v-for="s in data.stories" :key="s.id" class="card">
                    <img v-if="s.imageUrl" :src="s.imageUrl" :alt="s.title" loading="lazy">
                    <span v-if="s.date" class="muted">{{ formatShortDateId(s.date) }}</span>
                    <h3>{{ s.title }}</h3>
                    <p class="pre">{{ s.description }}</p>
                </article>
            </section>

            <section v-if="on('gallery') && data.gallery.length" id="galeri">
                <h2 class="pad">Galeri</h2>
                <div class="grid"><button v-for="(g, i) in data.gallery" :key="g.id" type="button"
                        :aria-label="`Perbesar foto ${i + 1}`" @click="zoom(i)"><img :src="g.url" :alt="g.altText ?? ''"
                            loading="lazy"></button></div>
                <dialog ref="dialog" @keydown.left="show(current - 1)" @keydown.right="show(current + 1)">
                    <img :src="data.gallery[current]?.url" :alt="data.gallery[current]?.altText ?? ''">
                    <div class="bar"><button type="button" @click="show(current - 1)" aria-label="Sebelumnya">
                            <ChevronLeft />
                        </button><button type="button" @click="dialog?.close()">Tutup</button><button type="button"
                            @click="show(current + 1)" aria-label="Berikutnya">
                            <ChevronRight />
                        </button></div>
                </dialog>
            </section>

            <section v-if="on('gifts') && data.gifts.length" id="hadiah" class="block">
                <h2>Tanda kasih</h2>
                <article v-for="g in data.gifts" :key="g.id" class="card">
                    <template v-if="g.type !== 'ADDRESS'">
                        <h3>{{ g.provider }}</h3>
                        <p class="number">{{ g.accountNumber }}</p>
                        <p class="muted">a.n. {{ g.accountHolder }}</p>
                        <button type="button" class="btn" @click="copy(g.accountNumber!.replace(/[\s-]/g, ''))">Salin
                            nomor</button>
                    </template>
                    <p v-else class="pre">{{ g.address }}</p>
                    <p v-if="g.description" class="muted">{{ g.description }}</p>
                </article>
            </section>

            <section v-if="on('rsvp') || on('wishes')" id="rsvp" class="block">
                <h2>RSVP &amp; komentar</h2>
                <ul v-if="wishes.length" class="comments">
                    <li v-for="w in wishes" :key="w.id"><b>{{ w.name }}</b> {{ w.message }}</li>
                </ul>
                <button v-if="cursor" type="button" class="link" @click="load(true)">Lihat komentar lainnya</button>
                <form novalidate @submit.prevent="submit">
                    <input v-model="form.website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
                    <input v-model="form.name" placeholder="Nama" aria-label="Nama"
                        maxlength="60"><small>{{ errors.name }}</small>
                    <template v-if="on('rsvp') && !rsvpSent">
                        <select v-model="form.status" aria-label="Kehadiran">
                            <option value="" disabled>Konfirmasi kehadiran</option>
                            <option value="ATTENDING">Hadir</option>
                            <option value="NOT_ATTENDING">Tidak hadir</option>
                            <option value="MAYBE">Masih ragu</option>
                        </select><small>{{ errors.status }}</small>
                        <input v-if="form.status === 'ATTENDING'" v-model.number="form.guestCount" type="number" min="1"
                            max="10" aria-label="Jumlah tamu">
                    </template>
                    <textarea v-if="on('wishes')" v-model="form.message" rows="3" maxlength="500"
                        placeholder="Tambahkan komentar berisi doa…"
                        aria-label="Ucapan" /><small>{{ errors.message }}</small>
                    <p v-if="notice" role="status">{{ notice }}</p>
                    <button type="submit" class="btn"
                        :disabled="pending || preview">{{ pending ? 'Mengirim…' : 'Kirim' }}</button>
                </form>
            </section>

            <footer>
                <p>Terima kasih atas doa dan kehadiran Anda.</p>
                <h2>{{ groomNick }} &amp; {{ brideNick }}</h2>
            </footer>
        </main>

        <dialog ref="storyEl" class="story" aria-label="Story" @close="story = null">
            <div v-if="story" class="stage" :class="{ held }">
                <img class="shot" :src="story.images[step]" alt="">
                <button type="button" class="zone prev" aria-label="Sebelumnya" @pointerdown="hold"
                    @pointerup="held = false" @pointercancel="held = false" @click="tap(-1)" />
                <button type="button" class="zone next" aria-label="Berikutnya" @pointerdown="hold"
                    @pointerup="held = false" @pointercancel="held = false" @click="tap(1)" />
                <div class="bars"><span v-for="(src, i) in story.images" :key="i"><i
                            :class="{ done: i < step, run: i === step }" @animationend="move(1)" /></span></div>
                <div class="who"><b>{{ story.title }}</b><button type="button" aria-label="Tutup" @click="closeStory">
                        <X :size="24" />
                    </button></div>
            </div>
        </dialog>

        <template v-if="usable">
            <audio ref="audio" :src="data.music!.audioUrl!" :loop="data.music!.loop" preload="none"
                @play="playing = true" @pause="playing = false" />
            <button v-if="ready" type="button" class="music" :aria-pressed="playing" aria-label="Musik" @click="toggle">
                <Pause v-if="playing" :size="20" />
                <Music v-else :size="20" />
            </button>
        </template>
    </div>
</template>

<style scoped src="~/assets/css/feed.css"></style>