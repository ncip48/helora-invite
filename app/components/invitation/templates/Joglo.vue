<script setup lang="ts">
import type { RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData, RenderPartner } from '#shared/types/render'
import { rsvpSubmitSchema, wishSubmitSchema } from '#shared/schemas/guest'
import { TIMEZONES } from '#shared/utils/datetime'

const props = defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean }>()
const runtime = useInvitationRuntime(props)
const { opened, coverUrl, firstEvent, target, on, open } = runtime

useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400;1,500&family=DM+Sans:wght@400;500&display=swap' }] })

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
    timer = setTimeout(() => { phase.value = 'open'; ready.value = true }, 2600)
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
const { public: { siteUrl } } = useRuntimeConfig()
const url = computed(() => `${siteUrl.replace(/\/$/, '')}/i/${props.data.slug}`)
const wa = computed(() => `https://wa.me/?text=${encodeURIComponent(`Kami mengundang Anda ke pernikahan ${props.data.coupleNames}. ${url.value}`)}`)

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
</script>

<template>
    <div class="tpl-joglo">
        <header id="scene" class="j-scene" :class="phase === 'cover' ? '' : phase" data-block="cover">
            <div class="abs">
                <div class="j-forest"><img class="" src="/themes/joglo/forest.webp" alt=""></div><img class="j-house"
                    src="/themes/joglo/house.webp" alt="">
            </div>
            <div class="j-foliage"><span class="fall fl"><svg viewBox="0 0 32 56" fill="none">
                        <path d="M9 47C-6 25 16 20 26 2C34 22 29 43 9 47Z" fill="#ae762d" stroke="#85531b" />
                        <path d="M9 47C2 24 19 23 26 2C25 23 15 32 9 47Z" fill="#edc67b" />
                        <path d="M6 55Q9 43 17 31T26 5M13 38Q20 36 25 29M17 31Q16 27 18 22M22 22L28 17" stroke="#fff1b0"
                            stroke-width="1.4" stroke-linecap="round" />
                    </svg></span><span class="fall fr"><svg viewBox="0 0 32 56" fill="none">
                        <path d="M9 47C-6 25 16 20 26 2C34 22 29 43 9 47Z" fill="#ae762d" stroke="#85531b" />
                        <path d="M9 47C2 24 19 23 26 2C25 23 15 32 9 47Z" fill="#edc67b" />
                        <path d="M6 55Q9 43 17 31T26 5M13 38Q20 36 25 29M17 31Q16 27 18 22M22 22L28 17" stroke="#fff1b0"
                            stroke-width="1.4" stroke-linecap="round" />
                    </svg></span><span class="corner cl"><img class="" src="/themes/joglo/foliage.webp"
                        alt=""></span><span class="corner cr"><img class="" src="/themes/joglo/foliage.webp"
                        alt=""></span></div>
            <div class="j-panel"><img class="em" src="/themes/joglo/gunungan.webp" alt="">
                <p class="eyebrow">THE WEDDING OF</p>
                <h1>{{ groomNick }} <span>&amp;</span> {{ brideNick }}</h1><span class="rule">✦</span>
                <p class="date">{{ dotDate }}</p>
                <p class="note">Dua hati, satu perjalanan.</p><a href="#quote" class="scroll"
                    aria-label="Lihat isi undangan"><span>↓</span></a>
            </div>
            <img class="j-floral" src="/themes/joglo/floral.webp" alt="">
            <div class="bugs">
                <div class="flight">
                    <div class="drift">
                        <div class="rise">
                            <div class="butterfly"><span class="wing left"></span><span class="wing right"></span><svg
                                    viewBox="0 0 128 100" fill="none">
                                    <path d="M64 40Q63 26 52 18M64 40Q65 26 76 18" stroke="#785020" stroke-width="1.8"
                                        stroke-linecap="round" />
                                    <path d="M64 78C60 70 59 57 60 50H68C69 57 68 70 64 78" fill="#9e6824"
                                        stroke="#64401d" stroke-width="1.5" />
                                    <g fill="#b28039" stroke="#6c4016" stroke-width="1.8">
                                        <circle cx="64" cy="40" r="4" />
                                        <ellipse cx="64" cy="50" rx="4.7" ry="9" />
                                    </g>
                                    <path d="M63 46L62 52M61 62H67M62 68H66" stroke="#ffe8a4" stroke-width="1.8"
                                        stroke-linecap="round" />
                                </svg></div>
                        </div>
                    </div>
                </div>
                <div class="flight">
                    <div class="drift">
                        <div class="rise">
                            <div class="butterfly"><span class="wing left"></span><span class="wing right"></span><svg
                                    viewBox="0 0 128 100" fill="none">
                                    <path d="M64 40Q63 26 52 18M64 40Q65 26 76 18" stroke="#785020" stroke-width="1.8"
                                        stroke-linecap="round" />
                                    <path d="M64 78C60 70 59 57 60 50H68C69 57 68 70 64 78" fill="#9e6824"
                                        stroke="#64401d" stroke-width="1.5" />
                                    <g fill="#b28039" stroke="#6c4016" stroke-width="1.8">
                                        <circle cx="64" cy="40" r="4" />
                                        <ellipse cx="64" cy="50" rx="4.7" ry="9" />
                                    </g>
                                    <path d="M63 46L62 52M61 62H67M62 68H66" stroke="#ffe8a4" stroke-width="1.8"
                                        stroke-linecap="round" />
                                </svg></div>
                        </div>
                    </div>
                </div>
                <div class="flight">
                    <div class="drift">
                        <div class="rise">
                            <div class="butterfly"><span class="wing left"></span><span class="wing right"></span><svg
                                    viewBox="0 0 128 100" fill="none">
                                    <path d="M64 40Q63 26 52 18M64 40Q65 26 76 18" stroke="#785020" stroke-width="1.8"
                                        stroke-linecap="round" />
                                    <path d="M64 78C60 70 59 57 60 50H68C69 57 68 70 64 78" fill="#9e6824"
                                        stroke="#64401d" stroke-width="1.5" />
                                    <g fill="#b28039" stroke="#6c4016" stroke-width="1.8">
                                        <circle cx="64" cy="40" r="4" />
                                        <ellipse cx="64" cy="50" rx="4.7" ry="9" />
                                    </g>
                                    <path d="M63 46L62 52M61 62H67M62 68H66" stroke="#ffe8a4" stroke-width="1.8"
                                        stroke-linecap="round" />
                                </svg></div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="curtain">
                <div class="side kr"><span class="c up"><img class="" src="/themes/joglo/foliage-gold-left.webp"
                            alt=""></span><span class="c mid"><img class="" src="/themes/joglo/foliage-gold-left.webp"
                            alt=""></span><span class="c low"><img class="" src="/themes/joglo/foliage-gold-left.webp"
                            alt=""></span>
                </div>
                <div class="side kn"><span class="c up"><img class="" src="/themes/joglo/foliage-gold-right.webp"
                            alt=""></span><span class="c mid"><img class="" src="/themes/joglo/foliage-gold-right.webp"
                            alt=""></span><span class="c low"><img class="" src="/themes/joglo/foliage-gold-right.webp"
                            alt=""></span>
                </div>
            </div><img class="j-gate" src="/themes/joglo/gate.webp" alt="">

            <div class="j-cover">
                <img class="em" src="/themes/joglo/gunungan.webp" alt="">
                <p class="eyebrow">WEDDING INVITATION</p>
                <h2>{{ groomNick }} <span>&amp;</span> {{ brideNick }}</h2>
                <p>Kepada Yth.</p><strong>{{ data.guestName || 'Bapak/Ibu/Saudara/i' }}</strong>
                <p class="tempat">di tempat</p>
                <button type="button" class="btn" @click="buka">Buka Undangan</button>
            </div>
            <span class="caption">JOGLO HERITAGE · SELARAS</span>
        </header>

        <main v-if="ready" id="isi">
            <section id="quote" class="sec" data-block="hero">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <img v-if="coverUrl" v-reveal class="q-foto" :src="coverUrl" alt="Foto mempelai">
                <div v-reveal class="q-kotak">
                    <h2>QS. Ar-Rum 30:21</h2>
                    <p>{{ data.couple.quote || 'Pasangan menjadi tempat menemukan ketenteraman, dengan kasih dan rahmat yang Allah hadirkan di antara keduanya.' }}
                    </p>
                </div>
            </section>

            <section id="couple" class="sec" data-block="couple">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <p v-reveal class="eyebrow">SEBUAH AWAL YANG INDAH</p>
                <h2 v-reveal>Menjadi satu, selamanya.</h2>
                <p class="intro">
                    {{ data.couple.introduction || 'Dengan penuh rasa syukur dan bahagia, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan berbagi doa di hari pernikahan kami.' }}
                </p>
                <template v-for="(x, i) in people" :key="x.child">
                    <span v-if="i" v-reveal class="dan">&amp;</span>
                    <div v-reveal class="orang" :class="x.side">
                        <div v-if="x.p.photoUrl" class="potret"><img :src="x.p.photoUrl" :alt="x.p.fullName"
                                loading="lazy"></div>
                        <h3>{{ x.p.fullName }}</h3>
                        <p v-if="parents(x.p)">{{ x.child }}<template v-if="x.p.childOrder">
                                ke-{{ x.p.childOrder }}</template> dari {{ parents(x.p) }}</p>
                        <a v-if="x.p.instagram" class="ig" :href="`https://instagram.com/${x.p.instagram}`"
                            target="_blank" rel="noopener noreferrer">@{{ x.p.instagram }}</a>
                    </div>
                </template>
            </section>

            <section v-if="on('countdown') && day" id="hitung" class="sec">
                <div class="slide" aria-hidden="true"><img v-for="(src, i) in photos" :key="i" :src="src"
                        :class="{ aktif: i === slide }" alt=""></div>
                <div class="teduh" />
                <button id="jeda" type="button" :aria-pressed="slidePaused"
                    @click="slidePaused = !slidePaused">{{ slidePaused ? 'Putar foto' : 'Jeda foto' }}</button>
                <div class="isi-h">
                    <p class="eyebrow">SAVE THE DATE</p><span class="batang" />
                    <h2 class="tgl"><span class="hr">{{ fmtDay({ day: 'numeric' }) }}</span><span
                            class="bln">{{ fmtDay({ month: 'long' }) }}</span><span
                            class="thn">{{ fmtDay({ year: 'numeric' }) }}</span></h2>
                    <div id="angka" role="timer">
                        <div v-for="p in parts" :key="p.label"><strong>{{ p.value }}</strong><span>{{ p.label }}</span>
                        </div>
                    </div>
                </div>
            </section>

            <section v-if="data.events.length" class="sec" data-block="events">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <p v-reveal class="eyebrow">DENGAN DOA &amp; RESTU</p>
                <h2 v-reveal>Hari yang kami nantikan</h2>
                <article v-for="(e, i) in data.events" :key="e.id" v-reveal class="acara"
                    :class="i % 2 ? 'kanan' : 'kiri'">
                    <span class="bintang">✦</span>
                    <h3>{{ e.name }}</h3>
                    <p>{{ formatDateId(e.date) }}<br>{{ e.startTime }}<template v-if="e.endTime"> –
                            {{ e.endTime }}</template> {{ tz(e.timezone) }}</p>
                    <p class="lokasi">{{ e.venueName }}</p>
                    <p>{{ e.address }}</p>
                    <p v-if="e.description">{{ e.description }}</p>
                    <div v-if="safeHttpUrl(e.mapsUrl)" class="aksi"><a class="btn" :href="safeHttpUrl(e.mapsUrl)!"
                            target="_blank" rel="noopener noreferrer">Lihat lokasi</a></div>
                </article>
            </section>

            <section v-if="on('story') && data.stories.length" class="sec" data-block="story">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <div class="latar" aria-hidden="true"><img src="/themes/joglo/story-background-v1.webp" alt="">
                    <div />
                </div>
                <p v-reveal class="eyebrow">JEJAK DUA HATI</p>
                <h2 v-reveal>Cerita kami</h2>
                <article v-for="(s, i) in data.stories" :key="s.id" v-reveal class="kisah"
                    :class="i % 2 ? 'kanan' : 'kiri'">
                    <span class="no">{{ String(i + 1).padStart(2, '0') }}</span>
                    <img v-if="s.imageUrl" class="kisah-foto" :src="s.imageUrl" :alt="s.title" loading="lazy">
                    <p v-if="s.date" class="eyebrow">{{ formatShortDateId(s.date) }}</p>
                    <h3>{{ s.title }}</h3>
                    <p class="teks">{{ s.description }}</p>
                </article>
            </section>

            <section v-if="on('gallery') && data.gallery.length" class="sec" data-block="gallery">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <p v-reveal class="eyebrow">KENANGAN DALAM BINGKAI</p>
                <h2 v-reveal>Sepenggal kebahagiaan</h2>
                <div id="galeri"><button v-for="(g, i) in data.gallery" :key="g.id" type="button"
                        :class="{ besar: i < 4 }" :aria-label="`Perbesar foto ${i + 1}`" @click="zoom(i)"><img
                            :src="g.url" :alt="g.altText ?? ''" loading="lazy"></button></div>
                <dialog id="zoom" ref="dialog" @keydown.left="show(current - 1)" @keydown.right="show(current + 1)">
                    <div class="bar"><span>{{ current + 1 }} / {{ data.gallery.length }}</span><button type="button"
                            @click="dialog?.close()">Tutup</button></div>
                    <img :src="data.gallery[current]?.url" :alt="data.gallery[current]?.altText ?? ''">
                    <div class="bar"><button type="button" @click="show(current - 1)">Sebelumnya</button><button
                            type="button" @click="show(current + 1)">Berikutnya</button></div>
                </dialog>
            </section>

            <section v-if="on('gifts') && data.gifts.length" class="sec" data-block="gifts">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <p v-reveal class="eyebrow">TANDA KASIH</p>
                <h2 v-reveal>Wedding gift</h2>
                <p>Kehadiran dan doa Anda adalah hadiah terindah bagi kami.</p>
                <article v-for="(g, i) in data.gifts" :key="g.id" v-reveal class="kado"
                    :class="i % 2 ? 'kanan' : 'kiri'">
                    <template v-if="g.type !== 'ADDRESS'">
                        <h3>{{ g.provider }}</h3>
                        <p class="rek">{{ g.accountNumber }}</p>
                        <p>a.n. {{ g.accountHolder }}</p>
                        <button type="button" class="btn outline-btn"
                            @click="copy(g.accountNumber!.replace(/[\s-]/g, ''))">Salin nomor rekening</button>
                    </template>
                    <p v-else class="teks">{{ g.address }}</p>
                    <p v-if="g.description">{{ g.description }}</p>
                </article>
            </section>

            <section v-if="on('rsvp') || on('wishes')" class="sec" data-block="rsvp">
                <div v-watch class="orn" aria-hidden="true"><img class="em" src="/themes/joglo/gunungan.webp"
                        alt=""><img class="tl" src="/themes/joglo/foliage.webp" alt=""><img class="tr"
                        src="/themes/joglo/foliage.webp" alt=""><img class="bl" src="/themes/joglo/foliage.webp"
                        alt=""><img class="br" src="/themes/joglo/foliage.webp" alt=""></div>
                <p v-reveal class="eyebrow">SAMPAI JUMPA DI HARI BAHAGIA</p>
                <h2 v-reveal>Doa &amp; kehadiran</h2>
                <form id="rsvp" novalidate @submit.prevent="submit">
                    <input v-model="form.website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
                    <label>Nama Anda<input v-model="form.name" class="field" maxlength="60" autocomplete="name"
                            placeholder="Nama lengkap"><small>{{ errors.name }}</small></label>
                    <template v-if="on('rsvp') && !rsvpSent">
                        <label>Konfirmasi kehadiran<select v-model="form.status" class="field">
                                <option value="" disabled>Pilih</option>
                                <option value="ATTENDING">Hadir</option>
                                <option value="NOT_ATTENDING">Tidak hadir</option>
                                <option value="MAYBE">Masih ragu</option>
                            </select><small>{{ errors.status }}</small></label>
                        <label v-if="form.status === 'ATTENDING'">Jumlah tamu<input v-model.number="form.guestCount"
                                class="field" type="number" min="1"
                                max="10"><small>{{ errors.guestCount }}</small></label>
                    </template>
                    <label v-if="on('wishes')">Ucapan &amp; doa<textarea v-model="form.message" class="field" rows="4"
                            maxlength="500"
                            placeholder="Tuliskan doa terbaik Anda…" /><small>{{ errors.message }}</small></label>
                    <p v-if="preview">Pratinjau: formulir aktif setelah undangan dipublikasikan.</p>
                    <p v-if="notice" role="status">{{ notice }}</p>
                    <button type="submit" class="btn"
                        :disabled="pending || preview">{{ pending ? 'Mengirim…' : 'Kirim konfirmasi & ucapan' }}</button>
                </form>
                <div v-if="wishes.length" id="ucapan">
                    <article v-for="w in wishes" :key="w.id"><strong>{{ w.name }}</strong>
                        <p>{{ w.message }}</p>
                    </article>
                </div>
                <button v-if="cursor" type="button" class="btn outline-btn" @click="load(true)">Muat lebih
                    banyak</button>
            </section>

            <footer class="sec" data-block="closing">
                <img class="gn" src="/themes/joglo/gunungan.webp" alt="">
                <p>Terima kasih telah menjadi bagian dari cerita dan kebahagiaan kami.</p>
                <h2>{{ groomNick }} &amp; {{ brideNick }}</h2>
                <div v-if="!preview || data.status === 'PUBLISHED'" class="aksi"><a class="btn" :href="wa"
                        target="_blank" rel="noopener noreferrer">Bagikan via WhatsApp</a><button type="button"
                        class="btn outline-btn" @click="copy(url, 'Tautan undangan disalin.')">Salin tautan</button>
                </div>
                <button id="ulang" type="button" @click="replay">↻ Putar kembali pembukaan</button>
                <span class="cap">JOGLO HERITAGE · SELARAS</span>
            </footer>
        </main>

        <template v-if="usable">
            <audio ref="audio" :src="data.music!.audioUrl!" :loop="data.music!.loop" preload="none"
                @play="playing = true" @pause="playing = false" />
            <button v-if="ready" id="musik" type="button" :aria-label="playing ? 'Jeda musik' : 'Putar musik'"
                :aria-pressed="playing" @click="toggle">{{ playing ? '❚❚' : '♪' }}</button>
        </template>
    </div>
</template>