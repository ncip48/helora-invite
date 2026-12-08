<script setup lang="ts">
import type { TemplateConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData; config: TemplateConfig; preview?: boolean; fullscreen?: boolean }>()
const { opened, music, cssVars, coverUrl, firstEvent, target, on, open } = useInvitationRuntime(props)
</script>

<template>
  <div class="tpl tpl-javanese" :style="cssVars">
    <!-- Background Pattern (Damask/Batik tersembunyi) -->
    <div class="jv-bg-pattern" aria-hidden="true" />

    <!-- ===== ORNAMEN BINGKAI SUDUT (GEBER) ===== -->
    <div class="jv-corner jv-corner--tl" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <path d="M0 0h100v2H4v96H0V0Z" fill="currentColor"/>
        <path d="M8 8h12v12H8zM8 28h4v4H8zM28 8h4v4h-4z" fill="currentColor"/>
        <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
        <path d="M20 20c10 0 20 10 20 20M20 20c0 10 10 20 20 20" stroke="currentColor" stroke-width="1.5"/>
        <path d="M5 50c15 0 30 15 30 30M50 5c0 15 15 30 30 30" stroke="currentColor" stroke-width=".8"/>
      </svg>
    </div>
    <div class="jv-corner jv-corner--tr" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <path d="M0 0h100v2H4v96H0V0Z" fill="currentColor"/>
        <path d="M8 8h12v12H8zM8 28h4v4H8zM28 8h4v4h-4z" fill="currentColor"/>
        <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
        <path d="M20 20c10 0 20 10 20 20M20 20c0 10 10 20 20 20" stroke="currentColor" stroke-width="1.5"/>
        <path d="M5 50c15 0 30 15 30 30M50 5c0 15 15 30 30 30" stroke="currentColor" stroke-width=".8"/>
      </svg>
    </div>

    <!-- ===== COVER / GUNUNGAN ===== -->
    <header class="jv-cover" :class="{ 'jv-cover--full': fullscreen }">
      <img v-if="coverUrl" :src="coverUrl" alt="" class="jv-cover-img" fetchpriority="high">
      <div class="jv-cover-shade" aria-hidden="true" />

      <!-- Ornamen Atas -->
      <svg class="jv-top-ornament" viewBox="0 0 400 100" fill="none" aria-hidden="true">
        <path d="M200 100c-20-30-50-40-80-40-40 0-70 20-90 40H200Z" fill="currentColor" opacity=".8"/>
        <path d="M200 100c20-30 50-40 80-40 40 0 70 20 90 40H200Z" fill="currentColor" opacity=".8"/>
        <path d="M200 100c-10-40-40-60-80-70 30 0 60 10 80 30 20-20 50-30 80-30-40 10-70 30-80 70Z" stroke="currentColor" stroke-width="2" fill="none"/>
        <circle cx="200" cy="70" r="10" fill="currentColor"/>
        <path d="M120 60c-20-10-40-10-60 0 20-5 40 0 60 10M280 60c20-10 40-10 60 0-20-5-40 0-60 10" stroke="currentColor" stroke-width="2"/>
      </svg>

      <div class="jv-cover-inner">
        <p class="jv-cover-eyebrow">THE WEDDING OF</p>
        
        <!-- Nama & Gunungan -->
        <div class="jv-cover-names-wrapper">
          <h1 class="jv-cover-name">{{ data.couple.groom.name }}</h1>
          
          <!-- Gunungan Wayang -->
          <svg class="jv-gunungan" viewBox="0 0 120 160" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="jvGoldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#f5d77b"/>
                <stop offset="50%" stop-color="#d4af37"/>
                <stop offset="100%" stop-color="#a67c00"/>
              </linearGradient>
            </defs>
            <!-- Siluet Luar -->
            <path d="M60 5c10 20 25 30 35 45 10 20 10 40 5 60-5 15-15 25-20 35H40c-5-10-15-20-20-35-5-20-5-40 5-60 10-15 25-25 35-45Z" fill="url(#jvGoldGrad)" opacity=".9"/>
            <!-- Detail Ukiran -->
            <path d="M60 20c5 15 15 25 20 35 5 15 5 30 0 45-3 10-10 20-20 30-10-10-17-20-20-30-5-15-5-30 0-45 5-10 15-20 20-35Z" stroke="#1a1a1a" stroke-width="1.5" fill="none"/>
            <path d="M60 50c-5 10-10 15-10 25 0 10 5 20 10 25 5-5 10-15 10-25 0-10-5-15-10-25Z" fill="#1a1a1a"/>
            <circle cx="60" cy="95" r="4" fill="url(#jvGoldGrad)"/>
            <!-- Ornamen Bunga di Bawah -->
            <path d="M40 145c10-5 20-5 20 5 0-10 10-10 20-5M50 150c5-5 10-5 10 5 0-10 5-10 10-5" stroke="url(#jvGoldGrad)" stroke-width="2" fill="none"/>
          </svg>

          <h1 class="jv-cover-name">{{ data.couple.bride.name }}</h1>
        </div>

        <!-- Pita Tanggal (Ribbon) -->
        <div class="jv-ribbon-wrapper">
          <div class="jv-ribbon">
            <span class="jv-ribbon-text">{{ firstEvent ? formatDateId(firstEvent.date) : 'Tanggal Pernikahan' }}</span>
          </div>
        </div>

        <p v-if="data.guestName" class="jv-cover-guest">
          <span class="jv-cover-guest-label">Kepada Yth. Bapak/Ibu/Saudara/i</span>
          <strong>{{ data.guestName }}</strong>
        </p>

        <button v-if="!opened" type="button" class="jv-btn jv-btn--gold" @click="open">
          Buka Undangan
        </button>
      </div>

      <!-- Ornamen Bawah -->
      <svg class="jv-bottom-ornament" viewBox="0 0 400 100" fill="none" aria-hidden="true">
        <path d="M200 0c-20 30-50 40-80 40-40 0-70-20-90-40H200Z" fill="currentColor" opacity=".8"/>
        <path d="M200 0c20 30 50 40 80 40 40 0 70-20 90-40H200Z" fill="currentColor" opacity=".8"/>
        <path d="M200 0c-10 40-40 60-80 70 30 0 60-10 80-30 20 20 50 30 80 30-40-10-70-30-80-70Z" stroke="currentColor" stroke-width="2" fill="none"/>
        <circle cx="200" cy="30" r="10" fill="currentColor"/>
      </svg>
    </header>

    <template v-if="opened">
      <!-- ===== MEMPELAI ===== -->
      <section class="jv-section" aria-labelledby="jv-couple-h">
        <p class="jv-eyebrow">Bismillahirrahmanirrahim</p>
        <h2 id="jv-couple-h" class="jv-title">Mempelai</h2>
        <p v-if="data.couple.introduction" class="jv-muted jv-intro">{{ data.couple.introduction }}</p>

        <div class="jv-couple-grid">
          <TplPartner :partner="data.couple.groom" child="Putra" class="jv-partner" />
          <div class="jv-amp" aria-hidden="true"> & </div>
          <TplPartner :partner="data.couple.bride" child="Putri" class="jv-partner" />
        </div>

        <blockquote v-if="data.couple.quote" class="jv-quote">
          “{{ data.couple.quote }}”
        </blockquote>
      </section>

      <div class="jv-divider" aria-hidden="true"></div>

      <!-- ===== ACARA (AKAD & RESEPSI) ===== -->
      <TplEvents :events="data.events" class="jv-events" />

      <div class="jv-divider" aria-hidden="true"></div>

      <TplCountdown v-if="on('countdown')" :target="target" class="jv-countdown" />
      <TplStory v-if="on('story')" :stories="data.stories" />
      <TplGallery v-if="on('gallery')" :images="data.gallery" />
      <TplGifts v-if="on('gifts')" :gifts="data.gifts" />
      <TplRsvp v-if="on('rsvp')" :data="data" :preview="preview" />
      <TplWishes v-if="on('wishes')" :data="data" :preview="preview" />

      <TplShare v-if="!preview || data.status === 'PUBLISHED'" :data="data" />

      <!-- ===== FOOTER ===== -->
      <footer class="jv-section jv-footer">
        <p class="jv-muted jv-footer-text">
          Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
        </p>
        <p class="jv-footer-names">{{ data.coupleNames }}</p>
      </footer>

      <!-- Ornamen Bawah (Footer) -->
      <svg class="jv-footer-ornament" viewBox="0 0 400 60" fill="none" aria-hidden="true">
        <path d="M0 60c50-20 100-30 150-30 20 0 40 5 50 15 10-10 30-15 50-15 50 0 100 10 150 30H0Z" fill="currentColor" opacity=".5"/>
      </svg>
    </template>

    <TplMusic ref="music" :music="data.music" />
  </div>
</template>