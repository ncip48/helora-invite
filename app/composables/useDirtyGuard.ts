/** Peringatkan user saat meninggalkan halaman dengan perubahan belum tersimpan. */
export function useDirtyGuard(dirty: Ref<boolean>) {
  const { confirm } = useConfirm()
  onBeforeRouteLeave(async () => {
    if (!dirty.value) return true
    return confirm({ title: 'Perubahan belum disimpan', description: 'Jika Anda pergi sekarang, perubahan akan hilang.', confirmLabel: 'Tinggalkan', cancelLabel: 'Tetap di sini', danger: true })
  })
  if (import.meta.client) {
    useEventListener(window, 'beforeunload', (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault() })
  }
}
