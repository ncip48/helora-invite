import type { InvitationSummary } from '#shared/types/invitation'

type Target = Pick<InvitationSummary, 'id' | 'title' | 'slug'>

export function useInvitationActions() {
  const toast = useToast()
  const { confirm } = useConfirm()
  const origin = useRequestURL().origin
  const publicUrl = (slug: string) => `${origin}/i/${slug}`

  async function copyUrl(inv: Target) {
    try { await navigator.clipboard.writeText(publicUrl(inv.slug)); toast.show('URL undangan disalin.') }
    catch { toast.show(`Salin manual: ${publicUrl(inv.slug)}`, 6000) }
  }
  async function publish(inv: Target) {
    try { await $fetch(`/api/invitations/${inv.id}/publish`, { method: 'POST' }); toast.show('Undangan dipublikasikan.'); return true }
    catch (e) { toast.show(apiError(e).message, 5000); return false }
  }
  async function unpublish(inv: Target) {
    if (!(await confirm({ title: 'Tarik undangan dari publik?', description: 'Tautan undangan tidak akan bisa dibuka sampai Anda mempublikasikannya lagi.', confirmLabel: 'Tarik undangan', danger: true }))) return false
    try { await $fetch(`/api/invitations/${inv.id}/unpublish`, { method: 'POST' }); toast.show('Undangan kembali ke draft.'); return true }
    catch (e) { toast.show(apiError(e).message); return false }
  }
  async function duplicate(inv: Target) {
    try {
      const copy = await $fetch<{ id: string }>(`/api/invitations/${inv.id}/duplicate`, { method: 'POST' })
      toast.show('Undangan diduplikasi sebagai draft.')
      return copy.id
    } catch (e) { toast.show(apiError(e).message); return null }
  }
  async function remove(inv: Target) {
    if (!(await confirm({ title: `Hapus "${inv.title}"?`, description: 'Seluruh konten undangan ikut terhapus permanen dan tautan publiknya tidak bisa dibuka lagi.', confirmLabel: 'Hapus permanen', danger: true }))) return false
    try { await $fetch(`/api/invitations/${inv.id}` as string, { method: 'DELETE' }); toast.show('Undangan dihapus.'); return true }
    catch (e) { toast.show(apiError(e).message); return false }
  }
  return { publicUrl, copyUrl, publish, unpublish, duplicate, remove }
}
