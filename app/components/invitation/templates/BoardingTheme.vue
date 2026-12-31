<script setup lang="ts">
import { ChevronLeft, ChevronRight, MapPin, Music, Pause, Plane, X } from 'lucide-vue-next'
import type { RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData, RenderPartner } from '#shared/types/render'
import { rsvpSubmitSchema, wishSubmitSchema } from '#shared/schemas/guest'
import { TIMEZONES } from '#shared/utils/datetime'

const props = defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean }>()
const runtime = useInvitationRuntime(props)
const { opened, coverUrl, firstEvent, target, on, open } = runtime

useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700&family=Inter:wght@400;600&display=swap' }] })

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
    timer = setTimeout(() => { phase.value = 'open'; ready.value = true }, 900)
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

const code = (n: string) => n.slice(0, 3).toUpperCase()
const flight = computed(() => `${groomNick.value[0] ?? ''}${brideNick.value[0] ?? ''} ${fmtDay({ day: '2-digit', month: '2-digit' }).replace(/\D/g, '')}`.toUpperCase())
const tanggal = computed(() => fmtDay({ day: '2-digit', month: 'short', year: 'numeric' }))
</script>

<template>
    <div class="bp">
        <header v-if="phase !== 'open'" class="cover" :class="{ tear: phase === 'opening' }">
            <div class="ticket">
                <div class="band"><span>
                        <Plane :size="18" /> Boarding Pass
                    </span><span>{{ flight }}</span></div>
                <div class="body">
                    <p class="label">Wedding flight of</p>
                    <h1>{{ groomNick }} &amp; {{ brideNick }}</h1>
                    <div class="route"><b>{{ code(groomNick) }}</b><i />
                        <Plane :size="26" /><i /><b>{{ code(brideNick) }}</b>
                    </div>
                    <dl>
                        <div>
                            <dt>Penumpang</dt>
                            <dd>{{ data.guestName || 'Tamu Undangan' }}</dd>
                        </div>
                        <div>
                            <dt>Tanggal</dt>
                            <dd>{{ tanggal }}</dd>
                        </div>
                        <div>
                            <dt>Boarding</dt>
                            <dd>{{ firstEvent?.startTime ?? '-' }}</dd>
                        </div>
                        <div>
                            <dt>Kelas</dt>
                            <dd>Keluarga &amp; Sahabat</dd>
                        </div>
                    </dl>
                </div>
                <div class="stub">
                    <div class="barcode" aria-hidden="true" /><button type="button" class="btn" @click="buka">Buka
                        Undangan</button>
                </div>
            </div>
        </header>

        <main v-if="ready">
            <section v-if="on('countdown') && day" class="board">
                <p class="label">Keberangkatan menuju hari bahagia</p>
                <div class="flaps" role="timer">
                    <div v-for="p in parts" :key="p.label"><b :key="p.value">{{ p.value }}</b><span>{{ p.label }}</span>
                    </div>
                </div>
            </section>

            <section>
                <h2>Kapten &amp; Co-pilot</h2>
                <p v-if="data.couple.introduction">{{ data.couple.introduction }}</p>
                <article v-for="x in people" :key="x.child" class="card person">
                    <img v-if="x.p.photoUrl" :src="x.p.photoUrl" :alt="x.p.fullName" loading="lazy">
                    <div>
                        <p class="label">{{ x.child === 'Putra' ? 'Kapten' : 'Co-pilot' }}</p>
                        <h3>{{ x.p.fullName }}</h3>
                        <p v-if="parents(x.p)">{{ x.child }}<template v-if="x.p.childOrder">
                                ke-{{ x.p.childOrder }}</template> dari {{ parents(x.p) }}</p>
                        <a v-if="x.p.instagram" class="link" :href="`https://instagram.com/${x.p.instagram}`"
                            target="_blank" rel="noopener noreferrer">@{{ x.p.instagram }}</a>
                    </div>
                </article>
                <blockquote>
                    {{ data.couple.quote || 'Pasangan menjadi tempat menemukan ketenteraman, dengan kasih dan rahmat Allah di antara keduanya.' }}<cite>QS.
                        Ar-Rum : 21</cite></blockquote>
            </section>

            <section v-if="data.events.length">
                <h2>Jadwal penerbangan</h2>
                <article v-for="(e, i) in data.events" :key="e.id" v-reveal class="ticket">
                    <div class="band"><span>{{ e.name }}</span><span>Gate {{ i + 1 }}</span></div>
                    <div class="body">
                        <p class="time">{{ e.startTime }}<template v-if="e.endTime"> – {{ e.endTime }}</template>
                            <small>{{ tz(e.timezone) }}</small></p>
                        <p>{{ formatDateId(e.date) }}</p>
                        <p><b>{{ e.venueName }}</b></p>
                        <p>{{ e.address }}</p>
                        <p v-if="e.description">{{ e.description }}</p>
                    </div>
                    <div v-if="safeHttpUrl(e.mapsUrl)" class="stub"><a class="btn" :href="safeHttpUrl(e.mapsUrl)!"
                            target="_blank" rel="noopener noreferrer">
                            <MapPin :size="16" /> Navigasi
                        </a></div>
                </article>
            </section>

            <section v-if="on('story') && data.stories.length">
                <h2>Rute perjalanan</h2>
                <ol class="path">
                    <li v-for="s in data.stories" :key="s.id" v-reveal>
                        <Plane class="pin" :size="16" />
                        <p v-if="s.date" class="label">{{ formatShortDateId(s.date) }}</p>
                        <h3>{{ s.title }}</h3>
                        <img v-if="s.imageUrl" :src="s.imageUrl" :alt="s.title" loading="lazy">
                        <p class="pre">{{ s.description }}</p>
                    </li>
                </ol>
            </section>

            <section v-if="on('gallery') && data.gallery.length">
                <h2>Pemandangan dari jendela</h2>
                <div class="windows"><button v-for="(g, i) in data.gallery" :key="g.id" type="button"
                        :aria-label="`Perbesar foto ${i + 1}`" @click="zoom(i)"><img :src="g.url" :alt="g.altText ?? ''"
                            loading="lazy"></button></div>
                <dialog ref="dialog" @keydown.left="show(current - 1)" @keydown.right="show(current + 1)">
                    <img :src="data.gallery[current]?.url" :alt="data.gallery[current]?.altText ?? ''">
                    <div class="bar"><button type="button" aria-label="Sebelumnya" @click="show(current - 1)">
                            <ChevronLeft />
                        </button><button type="button" aria-label="Tutup" @click="dialog?.close()">
                            <X />
                        </button><button type="button" aria-label="Berikutnya" @click="show(current + 1)">
                            <ChevronRight />
                        </button></div>
                </dialog>
            </section>

            <section v-if="on('gifts') && data.gifts.length">
                <h2>Bagasi kasih</h2>
                <article v-for="g in data.gifts" :key="g.id" class="card">
                    <template v-if="g.type !== 'ADDRESS'">
                        <p class="label">{{ g.provider }}</p>
                        <p class="time">{{ g.accountNumber }}</p>
                        <p>a.n. {{ g.accountHolder }}</p>
                        <button type="button" class="btn" @click="copy(g.accountNumber!.replace(/[\s-]/g, ''))">Salin
                            nomor</button>
                    </template>
                    <p v-else class="pre">{{ g.address }}</p>
                    <p v-if="g.description">{{ g.description }}</p>
                </article>
            </section>

            <section v-if="on('rsvp') || on('wishes')">
                <h2>Check-in &amp; doa</h2>
                <form class="card" novalidate @submit.prevent="submit">
                    <input v-model="form.website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
                    <input v-model="form.name" placeholder="Nama penumpang" aria-label="Nama"
                        maxlength="60"><small>{{ errors.name }}</small>
                    <template v-if="on('rsvp') && !rsvpSent">
                        <select v-model="form.status" aria-label="Kehadiran">
                            <option value="" disabled>Status check-in</option>
                            <option value="ATTENDING">Hadir</option>
                            <option value="NOT_ATTENDING">Tidak hadir</option>
                            <option value="MAYBE">Masih ragu</option>
                        </select><small>{{ errors.status }}</small>
                        <input v-if="form.status === 'ATTENDING'" v-model.number="form.guestCount" type="number" min="1"
                            max="10" aria-label="Jumlah tamu">
                    </template>
                    <textarea v-if="on('wishes')" v-model="form.message" rows="3" maxlength="500"
                        placeholder="Titip doa untuk mempelai…"
                        aria-label="Ucapan" /><small>{{ errors.message }}</small>
                    <p v-if="notice" role="status">{{ notice }}</p>
                    <button type="submit" class="btn"
                        :disabled="pending || preview">{{ pending ? 'Mengirim…' : 'Check-in' }}</button>
                </form>
                <div v-if="wishes.length" class="wishes">
                    <article v-for="w in wishes" :key="w.id" class="card"><b>{{ w.name }}</b>
                        <p class="pre">{{ w.message }}</p>
                    </article>
                </div>
                <button v-if="cursor" type="button" class="link" @click="load(true)">Muat lebih banyak</button>
            </section>

            <footer>
                <Plane :size="28" />
                <p>Terima kasih. Sampai jumpa di hari bahagia.</p>
                <h2>{{ groomNick }} &amp; {{ brideNick }}</h2>
            </footer>
        </main>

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

<style scoped src="~/assets/css/boarding.css"></style>