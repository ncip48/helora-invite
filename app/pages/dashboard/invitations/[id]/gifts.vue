<script setup lang="ts">
import { Plus, Gift, Copy } from 'lucide-vue-next'
import { giftSchema } from '#shared/schemas/content'
import type { GiftDto } from '#shared/types/invitation'

definePageMeta({ permission: 'gift.view' })

const { invitation, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = computed(() => `/api/invitations/${invitation.value.id}/gifts`)
const { data: gifts, refresh } = await useFetch<GiftDto[]>(base, { default: () => [] })
const writable = computed(() => canEdit.value && can('gift.update'))
const TYPE_LABEL = { BANK: 'Rekening bank', EWALLET: 'E-wallet', ADDRESS: 'Alamat kado' } as const

const open = ref(false)
const editingId = ref<string | null>(null)
const blank = () => ({ type: 'BANK' as GiftDto['type'], provider: '', accountNumber: '', accountHolder: '', address: '', description: '' })
const form = reactive(blank())
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(g?: GiftDto) {
  editingId.value = g?.id ?? null
  Object.assign(form, g ? { type: g.type, provider: g.provider ?? '', accountNumber: g.accountNumber ?? '', accountHolder: g.accountHolder ?? '', address: g.address ?? '', description: g.description ?? '' } : blank())
  errors.value = {}
  open.value = true
}
async function save() {
  errors.value = {}
  const parsed = giftSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(editingId.value ? `${base.value}/${editingId.value}` : base.value, { method: editingId.value ? 'PATCH' : 'POST', body: form })
    open.value = false
    toast.show('Data hadiah disimpan.')
    await refresh()
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}
async function remove(g: GiftDto) {
  if (!(await confirm({ title: 'Hapus data hadiah ini?', confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`${base.value}/${g.id}`, { method: 'DELETE' }); toast.show('Data hadiah dihapus.'); await refresh() }
  catch (e) { toast.show(apiError(e).message) }
}
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text.replace(/[\s-]/g, '')); toast.show('Nomor disalin.') } catch { toast.show(text) }
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="page-lead !mt-0">Rekening atau e-wallet untuk tamu yang ingin memberi hadiah. Jangan masukkan PIN, kode
        OTP, atau nomor kartu.</p>
      <button v-if="writable" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah
      </button>
    </div>

    <UiEmptyState v-if="!gifts.length" class="mt-6" title="Belum ada data hadiah"
      text="Bagian ini opsional. Jika kosong, tidak ditampilkan di undangan." :icon="Gift" />
    <ul v-else class="mt-6 grid gap-4 md:grid-cols-2">
      <li v-for="g in gifts" :key="g.id" class="card card-pad">
        <span class="badge badge-accent">{{ TYPE_LABEL[g.type] }}</span>
        <template v-if="g.type !== 'ADDRESS'">
          <h2 class="mt-3 text-lg font-extrabold">{{ g.provider }}</h2>
          <p class="mt-1 flex items-center gap-2 text-xl font-bold tracking-wide">{{ g.accountNumber }}
            <button class="icon-btn-plain !size-8" :aria-label="`Salin nomor ${g.provider}`"
              @click="copy(g.accountNumber!)">
              <Copy class="icon" aria-hidden="true" />
            </button>
          </p>
          <p class="text-sm text-muted">a.n. {{ g.accountHolder }}</p>
        </template>
        <p v-else class="mt-3 whitespace-pre-line text-sm font-semibold">{{ g.address }}</p>
        <p v-if="g.description" class="mt-2 text-sm text-muted">{{ g.description }}</p>
        <div v-if="writable" class="mt-4 flex gap-2"><button class="btn btn-ghost btn-xs"
            @click="openDialog(g)">Ubah</button><button class="btn btn-danger btn-xs" @click="remove(g)">Hapus</button>
        </div>
      </li>
    </ul>

    <UiDialog v-model="open" :title="editingId ? 'Ubah data hadiah' : 'Tambah data hadiah'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Jenis" for="g-type"><select id="g-type" v-model="form.type" class="input">
            <option v-for="(l, k) in TYPE_LABEL" :key="k" :value="k">{{ l }}</option>
          </select></FormsFormField>
        <template v-if="form.type !== 'ADDRESS'">
          <FormsFormField :label="form.type === 'BANK' ? 'Nama bank' : 'Nama e-wallet'" for="g-prov"
            :error="errors.provider"><input id="g-prov" v-model="form.provider" class="input"
              :placeholder="form.type === 'BANK' ? 'BCA' : 'GoPay'"></FormsFormField>
          <FormsFormField :label="form.type === 'BANK' ? 'Nomor rekening' : 'Nomor e-wallet'" for="g-num"
            :error="errors.accountNumber"><input id="g-num" v-model="form.accountNumber" class="input"
              inputmode="numeric" autocomplete="off"></FormsFormField>
          <FormsFormField label="Atas nama" for="g-holder" :error="errors.accountHolder"><input id="g-holder"
              v-model="form.accountHolder" class="input"></FormsFormField>
        </template>
        <FormsFormField v-else label="Alamat pengiriman kado" for="g-addr" :error="errors.address"><textarea id="g-addr"
            v-model="form.address" class="input textarea" maxlength="300" /></FormsFormField>
        <FormsFormField label="Keterangan" for="g-desc" :error="errors.description" hint="Opsional."><input id="g-desc"
            v-model="form.description" class="input" maxlength="300"></FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Simpan</button></div>
      </form>
    </UiDialog>
  </div>
</template>
