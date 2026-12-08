<script setup lang="ts">
import type { GiftDto } from '#shared/types/invitation'
defineProps<{ gifts: GiftDto[] }>()
const toast = useToast()
const LABEL = { BANK: 'Transfer bank', EWALLET: 'E-wallet', ADDRESS: 'Kirim kado' } as const
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text.replace(/[\s-]/g, '')); toast.show('Nomor disalin.') } catch { toast.show(text, 6000) }
}
</script>

<template>
  <section v-if="gifts.length" class="tpl-section" aria-labelledby="tpl-gifts-h">
    <p class="tpl-eyebrow">Tanda kasih</p>
    <h2 id="tpl-gifts-h" class="tpl-title">Hadiah Pernikahan</h2>
    <p class="tpl-muted mt-4">Doa restu Anda sudah menjadi hadiah terbaik. Namun jika ingin memberikan tanda kasih, dapat melalui:</p>
    <div class="mt-8 grid gap-5 @2xl:grid-cols-2">
      <article v-for="g in gifts" :key="g.id" class="tpl-card">
        <p class="tpl-eyebrow !mb-2">{{ LABEL[g.type] }}</p>
        <template v-if="g.type !== 'ADDRESS'">
          <p class="tpl-heading text-xl text-[var(--tpl-primary)]">{{ g.provider }}</p>
          <p class="mt-1 text-2xl font-semibold tracking-wider">{{ g.accountNumber }}</p>
          <p class="tpl-muted text-sm">a.n. {{ g.accountHolder }}</p>
          <button type="button" class="tpl-btn-ghost mt-4" @click="copy(g.accountNumber!)">Salin nomor</button>
        </template>
        <p v-else class="whitespace-pre-line">{{ g.address }}</p>
        <p v-if="g.description" class="tpl-muted mt-3 text-sm">{{ g.description }}</p>
      </article>
    </div>
  </section>
</template>
