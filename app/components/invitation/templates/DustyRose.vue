<script setup lang="ts">
import type { RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean }>()
const { opened, music, cssVars, coverUrl, firstEvent, target, on, open } = useInvitationRuntime(props)

// Font khusus tema (tulisan tangan & Arab). Font dari config (Cormorant/Jakarta) sudah dimuat oleh useInvitationRuntime.
useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Amiri:wght@400;700&display=swap' }] })

// PENTING: jangan membuat `const data = props.data` — itu menyalin nilai sekali saja (tidak reaktif) dan
// menutupi prop `data`, sehingga pratinjau builder/dashboard tidak ikut berubah saat data diedit.
const nick = (p: { nickname: string | null; fullName: string }) => p.nickname || p.fullName.split(' ')[0] || ''
const groomNick = computed(() => nick(props.data.couple.groom))
const brideNick = computed(() => nick(props.data.couple.bride))

// Bagian yang kosong tidak ditampilkan beserta judulnya.
const hasEvents = computed(() => props.data.events.length > 0)
const hasStory = computed(() => on('story') && props.data.stories.length > 0)
const hasGallery = computed(() => on('gallery') && props.data.gallery.length > 0)
const hasGifts = computed(() => on('gifts') && props.data.gifts.length > 0)
const hasForms = computed(() => on('rsvp') || on('wishes'))

/**
 * Komponen section bersama (Tpl*) membawa judul + padding sendiri. Tema ini membuat judulnya sendiri (dr-sec-head),
 * jadi judul bawaan disembunyikan & padding dihapus lewat utilitas Tailwind — CSS tema tidak perlu diubah.
 */
const BARE = 'p-0 max-w-none [&>.tpl-eyebrow]:hidden [&>.tpl-title]:hidden'
/** Grid bawaan memakai container query lebar layar; di kolom 560px tema ini harus tetap 1 kolom. */
const ONE_COL = '[&>div]:grid-cols-1!'
/** .tpl-partner-photo bawaan punya tinggi tetap (size-40); tema memakai aspect-ratio, jadi tinggi harus auto. */
const PHOTO = '[&_.tpl-partner-photo]:h-auto!'
</script>

<template>
    <!-- overflow-x-clip (bukan hidden): hidden menjadikan .tpl scroll container sehingga tombol musik (sticky) tidak menempel di layar -->
    <div class="tpl tpl-dusty-rose overflow-x-clip!" :style="cssVars">

        <!-- ================= SAMPUL / COVER ================= -->
        <header class="dr-cover" :class="[{ 'dr-cover--leaving': opened }, !coverUrl && 'bg-[#5d3a41]']"
            data-block="cover">
            <img v-if="coverUrl" :src="coverUrl" alt="" class="dr-cover-bg" fetchpriority="high">
            <div class="dr-cover-veil" />

            <div class="dr-cover-content">
                <svg class="dr-orn-star" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                        d="M24 2c1.7 14.5 9.5 22.3 22 22-12.5-.3-20.3 7.5-22 22-1.7-14.5-9.5-22.3-22-22 12.5.3 20.3-7.5 22-22z" />
                </svg>

                <p class="dr-cover-lead dr-anim" style="--delay: 0.15s">The Wedding Of</p>
                <h1 class="dr-cover-names dr-anim" style="--delay: 0.35s">
                    {{ groomNick }} <span class="dr-amp">&amp;</span> {{ brideNick }}
                </h1>
                <p class="dr-cover-date dr-anim" style="--delay: 0.55s">
                    <template v-if="firstEvent">{{ formatDateId(firstEvent.date) }}</template>
                </p>

                <div class="dr-glass dr-cover-guest dr-anim" style="--delay: 0.8s">
                    <p class="dr-guest-label">Kepada Yth.</p>
                    <p class="dr-guest-sub">Bapak / Ibu / Saudara/i</p>
                    <p class="dr-guest-name">{{ data.guestName || 'Tamu Undangan' }}</p>
                </div>

                <button v-if="!opened" type="button" class="dr-btn dr-anim" style="--delay: 1.05s" @click="open">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
                        <path d="M3.5 7.5 12 13.5l8.5-6" />
                    </svg>
                    <span>Buka Undangan</span>
                </button>

                <p class="dr-cover-note dr-anim mt-6 text-[0.68rem] leading-snug text-white/65" style="--delay: 1.35s">
                    *Mohon maaf apabila terdapat kekeliruan penulisan nama &amp; gelar
                </p>
            </div>
        </header>

        <!-- ================= KONTEN UTAMA ================= -->
        <main v-if="opened" class="dr-page">

            <!-- HERO: bismillah, ayat, foto, hitung mundur -->
            <section class="dr-sec" data-block="hero">
                <div class="dr-container text-center">
                    <p class="dr-bismillah" lang="ar" dir="rtl">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</p>

                    <figure class="dr-card">
                        <p class="dr-quote-ar" lang="ar" dir="rtl">وَمِنْ اٰيٰتِهٖٓ اَنْ خَلَقَ لَكُمْ مِّنْ
                            اَنْفُسِكُمْ
                            اَزْوَاجًا لِّتَسْكُنُوْٓا اِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَّوَدَّةً وَّرَحْمَةً</p>
                        <p class="dr-quote-id">&ldquo;Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan
                            pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram
                            kepadanya...&rdquo;</p>
                        <!-- Kutipan yang diisi pemilik di dashboard ikut tampil (sebelumnya diabaikan) -->
                        <p v-if="data.couple.quote" class="dr-quote-id !mb-4 italic">&ldquo;{{ data.couple.quote
                        }}&rdquo;</p>
                        <figcaption class="dr-quote-src">&mdash; QS. Ar-Rum : 21 &mdash;</figcaption>
                    </figure>

                    <div class="dr-divider">
                        <span class="line" />
                        <svg class="dr-orn-star" viewBox="0 0 48 48" aria-hidden="true">
                            <path
                                d="M24 2c1.7 14.5 9.5 22.3 22 22-12.5-.3-20.3 7.5-22 22-1.7-14.5-9.5-22.3-22-22 12.5.3 20.3-7.5 22-22z" />
                        </svg>
                        <span class="line" />
                    </div>

                    <div v-if="coverUrl" class="dr-arch dr-hero-photo">
                        <img :src="coverUrl" alt="Foto utama" loading="lazy">
                    </div>

                    <h2 class="dr-hero-names">{{ groomNick }} <span class="dr-amp">&amp;</span> {{ brideNick }}</h2>
                    <p v-if="firstEvent" class="dr-hero-date">{{ formatDateId(firstEvent.date) }}</p>

                    <InvitationSectionsTplCountdown v-if="on('countdown')" :target="target" :class="BARE"
                        class="mt-6" />
                </div>
            </section>

            <!-- MEMPELAI (kontainer lebar agar 3 kolom di desktop tidak sempit) -->
            <section class="dr-sec" data-block="couple">
                <div class="dr-container--wide">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Dengan Memohon Rahmat &amp; Ridho Allah SWT</p>
                        <h2 class="dr-sec-title">Mempelai</h2>
                        <div class="dr-songket" aria-hidden="true" />
                        <p v-if="data.couple.introduction"
                            class="mx-auto mt-5 max-w-md text-sm font-light text-[var(--dr-muted)]">{{
                                data.couple.introduction
                            }}</p>
                    </header>

                    <div class="dr-p-grid">
                        <InvitationSectionsTplPartner :partner="data.couple.groom" child="Putra" class="dr-p-card"
                            :class="PHOTO" />

                        <div class="dr-gunungan" aria-hidden="true">
                            <svg viewBox="0 0 64 72" fill="none" stroke="currentColor" stroke-width="1.4"
                                stroke-linecap="round">
                                <path
                                    d="M32 4c7 9.5 15.5 17.5 15.5 30C47.5 48.5 40 60 32 68c-8-8-15.5-19.5-15.5-34C16.5 21.5 25 13.5 32 4z" />
                                <path
                                    d="M32 16c4.4 6.2 9.7 11.3 9.7 19.3 0 8.9-4.9 17.4-9.7 22.7-4.8-5.3-9.7-13.8-9.7-22.7 0-8 5.3-13.1 9.7-19.3z"
                                    opacity=".55" />
                                <circle cx="32" cy="36" r="3.2" />
                            </svg>
                        </div>

                        <InvitationSectionsTplPartner :partner="data.couple.bride" child="Putri" class="dr-p-card"
                            :class="PHOTO" />
                    </div>
                </div>
            </section>

            <!-- LOVE STORY (sebelumnya tidak ada sama sekali) -->
            <section v-if="hasStory" class="dr-sec" data-block="story">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Our Story</p>
                        <h2 class="dr-sec-title">Kisah Kami</h2>
                        <div class="dr-songket" aria-hidden="true" />
                    </header>
                    <InvitationSectionsTplStory :stories="data.stories" :class="BARE" />
                </div>
            </section>

            <!-- ACARA -->
            <section v-if="hasEvents" class="dr-sec dr-tint" data-block="events">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Save The Date</p>
                        <h2 class="dr-sec-title">Waktu &amp; Tempat</h2>
                        <div class="dr-songket" aria-hidden="true" />
                    </header>
                    <InvitationSectionsTplEvents :events="data.events" class="dr-events-wrapper"
                        :class="[BARE, ONE_COL]" />
                </div>
            </section>

            <!-- GALERI (varian masonry = tata letak 2 kolom yang dimaksud CSS tema) -->
            <section v-if="hasGallery" class="dr-sec" data-block="gallery">
                <div class="dr-container--wide">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Our Gallery</p>
                        <h2 class="dr-sec-title">Galeri Momen</h2>
                        <div class="dr-songket" aria-hidden="true" />
                    </header>
                    <InvitationSectionsTplGallery :images="data.gallery" variant="masonry" class="dr-gallery-wrapper"
                        :class="BARE" />
                </div>
            </section>

            <!-- RSVP & UCAPAN -->
            <section v-if="hasForms" class="dr-sec dr-tint" data-block="rsvp">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">RSVP &amp; Prayers</p>
                        <h2 class="dr-sec-title">Konfirmasi &amp; Ucapan</h2>
                        <div class="dr-songket" aria-hidden="true" />
                    </header>
                    <InvitationSectionsTplRsvp v-if="on('rsvp')" :data="data" :preview="preview" class="dr-form-wrapper"
                        :class="BARE" />
                    <InvitationSectionsTplWishes v-if="on('wishes')" :data="data" :preview="preview"
                        class="dr-form-wrapper mt-12" :class="BARE" />
                </div>
            </section>

            <!-- AMPLOP DIGITAL -->
            <section v-if="hasGifts" class="dr-sec" data-block="gifts">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Wedding Gift</p>
                        <h2 class="dr-sec-title">Amplop Digital</h2>
                        <div class="dr-songket" aria-hidden="true" />
                    </header>
                    <InvitationSectionsTplGifts :gifts="data.gifts" :class="[BARE, ONE_COL]" class="text-center" />
                </div>
            </section>

            <!-- BAGIKAN (sebelumnya tidak ada) -->
            <section v-if="!preview || data.status === 'PUBLISHED'"
                class="dr-container text-center [&_.tpl-share]:justify-center">
                <InvitationSectionsTplShare :data="data" />
            </section>

            <!-- FOOTER -->
            <footer class="dr-footer" data-block="closing">
                <div class="dr-container">
                    <p class="dr-footer-quote">Merupakan suatu kehormatan dan kebahagiaan bagi kami sekeluarga apabila
                        Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai.</p>
                    <p class="dr-footer-thanks">Wassalamu’alaikum Warahmatullahi Wabarakatuh</p>
                    <p class="dr-footer-names">{{ groomNick }} &amp; {{ brideNick }}</p>
                    <div class="dr-divider dr-divider--light">
                        <span class="line" />
                        <svg class="dr-orn-star" viewBox="0 0 48 48" aria-hidden="true">
                            <path
                                d="M24 2c1.7 14.5 9.5 22.3 22 22-12.5-.3-20.3 7.5-22 22-1.7-14.5-9.5-22.3-22-22 12.5.3 20.3-7.5 22-22z" />
                        </svg>
                        <span class="line" />
                    </div>
                    <p class="dr-footer-credit">Dengan cinta, keluarga besar kedua mempelai</p>
                </div>
            </footer>
        </main>

        <InvitationSectionsTplMusic ref="music" :music="data.music" />
    </div>
</template>