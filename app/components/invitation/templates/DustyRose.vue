<script setup lang="ts">
import type { TemplateConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData; config: TemplateConfig; preview?: boolean; fullscreen?: boolean }>()
const { opened, music, cssVars, coverUrl, firstEvent, target, on, open } = useInvitationRuntime(props)

const data = props.data

// Mengambil 1 kata pertama untuk nama panggilan di cover
const groomNick = computed(() => data.couple.groom.nickname || data.couple.groom.fullName.split(' ')[0])
const brideNick = computed(() => data.couple.bride.nickname || data.couple.bride.fullName.split(' ')[0])
</script>

<template>
    <div class="tpl tpl-dusty-rose" :style="cssVars">

        <!-- ================= SAMPUL / COVER ================= -->
        <header class="dr-cover" :class="{ 'dr-cover--leaving': opened }">
            <img v-if="coverUrl" :src="coverUrl" alt="" class="dr-cover-bg" fetchpriority="high">
            <div class="dr-cover-veil"></div>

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

                <p class="dr-cover-note dr-anim" style="--delay: 1.35s">*Mohon maaf apabila terdapat kekeliruan
                    penulisan nama &amp;
                    gelar</p>
            </div>
        </header>

        <!-- ================= KONTEN UTAMA ================= -->
        <main v-if="opened" class="dr-page">

            <!-- HERO (Bismillah, Quote, Foto, Countdown) -->
            <section class="dr-sec">
                <div class="dr-container text-center">
                    <p class="dr-bismillah">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</p>

                    <figure class="dr-card">
                        <p class="dr-quote-ar" dir="rtl">وَمِنْ اٰيٰتِهٖٓ اَنْ خَلَقَ لَكُمْ مِّنْ اَنْفُسِكُمْ
                            اَزْوَاجًا
                            لِّتَسْكُنُوْٓا اِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَّوَدَّةً وَّرَحْمَةً</p>
                        <p class="dr-quote-id">&ldquo;Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan
                            pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram
                            kepadanya...&rdquo;</p>
                        <figcaption class="dr-quote-src">&mdash; QS. Ar-Rum : 21 &mdash;</figcaption>
                    </figure>

                    <div class="dr-divider">
                        <span class="line"></span>
                        <svg class="dr-orn-star" viewBox="0 0 48 48">
                            <path
                                d="M24 2c1.7 14.5 9.5 22.3 22 22-12.5-.3-20.3 7.5-22 22-1.7-14.5-9.5-22.3-22-22 12.5.3 20.3-7.5 22-22z" />
                        </svg>
                        <span class="line"></span>
                    </div>

                    <!-- Gunakan coverUrl untuk foto hero -->
                    <div v-if="coverUrl" class="dr-arch dr-hero-photo">
                        <img :src="coverUrl" alt="Foto Utama" fetchpriority="high" />
                    </div>

                    <h2 class="dr-hero-names">{{ groomNick }} <span class="dr-amp">&amp;</span> {{ brideNick }}</h2>
                    <p v-if="firstEvent" class="dr-hero-date">{{ formatDateId(firstEvent.date) }}</p>

                    <TplCountdown v-if="on('countdown')" :target="target" class="mt-6" />
                </div>
            </section>

            <!-- PROFIL MEMPELAI -->
            <section class="dr-sec">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Dengan Memohon Rahmat &amp; Ridho Allah SWT</p>
                        <h2 class="dr-sec-title">Mempelai</h2>
                        <div class="dr-songket" aria-hidden="true"></div>
                    </header>

                    <div class="dr-p-grid">
                        <TplPartner :partner="data.couple.groom" child="Putra" class="dr-p-card" />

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

                        <TplPartner :partner="data.couple.bride" child="Putri" class="dr-p-card" />
                    </div>
                </div>
            </section>

            <!-- ACARA -->
            <section class="dr-sec dr-tint">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Save The Date</p>
                        <h2 class="dr-sec-title">Waktu &amp; Tempat</h2>
                        <div class="dr-songket" aria-hidden="true"></div>
                    </header>

                    <TplEvents :events="data.events" class="dr-events-wrapper" />
                </div>
            </section>

            <!-- GALERI -->
            <section v-if="on('gallery') && data.gallery?.length" class="dr-sec">
                <div class="dr-container--wide">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Our Gallery</p>
                        <h2 class="dr-sec-title">Galeri Momen</h2>
                        <div class="dr-songket" aria-hidden="true"></div>
                    </header>
                    <TplGallery :images="data.gallery" class="dr-gallery-wrapper" />
                </div>
            </section>

            <!-- RSVP & UCAPAN -->
            <section class="dr-sec dr-tint">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">RSVP &amp; Prayers</p>
                        <h2 class="dr-sec-title">Konfirmasi &amp; Ucapan</h2>
                        <div class="dr-songket" aria-hidden="true"></div>
                    </header>

                    <TplRsvp v-if="on('rsvp')" :data="data" :preview="preview" class="dr-form-wrapper" />
                    <TplWishes v-if="on('wishes')" :data="data" :preview="preview" class="mt-12" />
                </div>
            </section>

            <!-- AMPLOP DIGITAL -->
            <section v-if="on('gifts')" class="dr-sec">
                <div class="dr-container">
                    <header class="dr-sec-head">
                        <p class="dr-eyebrow">Wedding Gift</p>
                        <h2 class="dr-sec-title">Amplop Digital</h2>
                        <div class="dr-songket" aria-hidden="true"></div>
                    </header>
                    <TplGifts :gifts="data.gifts" />
                </div>
            </section>

            <!-- FOOTER -->
            <footer class="dr-footer">
                <div class="dr-container">
                    <p class="dr-footer-quote">Merupakan suatu kehormatan dan kebahagiaan bagi kami sekeluarga apabila
                        Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai.</p>
                    <p class="dr-footer-thanks">Wassalamu’alaikum Warahmatullahi Wabarakatuh</p>
                    <p class="dr-footer-names">{{ groomNick }} &amp; {{ brideNick }}</p>
                    <div class="dr-divider dr-divider--light">
                        <span class="line"></span>
                        <svg class="dr-orn-star" viewBox="0 0 48 48">
                            <path
                                d="M24 2c1.7 14.5 9.5 22.3 22 22-12.5-.3-20.3 7.5-22 22-1.7-14.5-9.5-22.3-22-22 12.5.3 20.3-7.5 22-22z" />
                        </svg>
                        <span class="line"></span>
                    </div>
                    <p class="dr-footer-credit">Dengan cinta, keluarga besar kedua mempelai</p>
                </div>
            </footer>

        </main>

        <TplMusic ref="music" :music="data.music" />
    </div>
</template>