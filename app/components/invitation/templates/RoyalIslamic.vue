<script setup lang="ts">
import type { TemplateConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData; config: TemplateConfig; preview?: boolean; fullscreen?: boolean }>()
const { opened, music, cssVars, coverUrl, firstEvent, target, on, open } = useInvitationRuntime(props)
</script>

<template>
    <div class="tpl tpl-royal" :style="cssVars">
        <!-- ===== COVER ===== -->
        <header class="tpl-cover" :class="{ 'tpl-cover-full': fullscreen }">
            <img v-if="coverUrl" :src="coverUrl" alt="" class="tpl-cover-img" fetchpriority="high">
            <div class="tpl-cover-shade" aria-hidden="true" />

            <!-- Ornamen Arabesque (Opsional, menggunakan CSS pseudo-element atau background) -->
            <div class="tpl-cover-pattern" aria-hidden="true"></div>

            <div class="w-full max-w-md relative z-10">
                <p class="text-xs font-medium uppercase tracking-[0.4em] text-[var(--tpl-accent)]">The Wedding of</p>

                <!-- Nama dipisah seperti di HTML (kiri & kanan) -->
                <h1 class="tpl-cover-names mt-5">
                    <span>{{ data.couple.groom.fullName.split(' ')[0] }}</span>
                    <span class="ampersand">&amp;</span>
                    <span>{{ data.couple.bride.fullName.split(' ')[0] }}</span>
                </h1>

                <p class="font-arab text-xl mt-4 opacity-80" aria-hidden="true">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم</p>
                <div class="tpl-ornament !text-[var(--tpl-accent)]" aria-hidden="true">❦</div>

                <p v-if="firstEvent" class="text-lg">{{ formatDateId(firstEvent.date) }}</p>
                <p v-if="data.guestName" class="mt-8 text-sm text-white/80">Kepada Yth.<br><strong
                        class="text-base text-[var(--tpl-accent)]">{{ data.guestName }}</strong></p>

                <button v-if="!opened" type="button"
                    class="tpl-btn-light mt-8 border-[var(--tpl-accent)] text-[var(--tpl-primary)]" @click="open">Buka
                    Undangan</button>
            </div>
        </header>

        <!-- ===== MAIN CONTENT ===== -->
        <template v-if="opened">
            <!-- Bismillah & Pembuka -->
            <section class="tpl-section" aria-labelledby="tpl-couple-h">
                <p class="tpl-eyebrow">Bismillahirrahmanirrahim</p>
                <h2 id="tpl-couple-h" class="tpl-title">Mempelai</h2>
                <p v-if="data.couple.introduction" class="tpl-muted mx-auto mt-5 max-w-xl">{{ data.couple.introduction
                    }}</p>

                <!-- Foto Mempelai (Menggunakan kelas tpl-partner bawaan yang dimodif di CSS) -->
                <div class="mt-12 grid gap-10">
                    <TplPartner :partner="data.couple.groom" child="Putra" />
                    <p class="tpl-heading text-5xl italic text-[var(--tpl-accent)]" aria-hidden="true">&amp;</p>
                    <TplPartner :partner="data.couple.bride" child="Putri" />
                </div>

                <p v-if="data.couple.quote"
                    class="tpl-heading mx-auto mt-14 max-w-xl text-xl italic text-[var(--tpl-primary)]">
                    “{{ data.couple.quote }}”</p>
            </section>

            <!-- Section Bawaan (Acara, Countdown, dll) -->
            <TplCountdown v-if="on('countdown')" :target="target" />
            <TplEvents :events="data.events" />
            <TplStory v-if="on('story')" :stories="data.stories" />
            <TplGallery v-if="on('gallery')" :images="data.gallery" />
            <TplGifts v-if="on('gifts')" :gifts="data.gifts" />
            <TplRsvp v-if="on('rsvp')" :data="data" :preview="preview" />
            <TplWishes v-if="on('wishes')" :data="data" :preview="preview" />

            <TplShare v-if="!preview || data.status === 'PUBLISHED'" :data="data" />

            <!-- Footer -->
            <footer class="tpl-section">
                <div class="tpl-ornament" aria-hidden="true">❦</div>
                <p class="tpl-muted mx-auto max-w-md">Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila
                    Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.</p>
                <p class="tpl-heading mt-6 text-3xl italic text-[var(--tpl-primary)]">{{ data.coupleNames }}</p>
            </footer>
        </template>

        <TplMusic ref="music" :music="data.music" />
    </div>
</template>