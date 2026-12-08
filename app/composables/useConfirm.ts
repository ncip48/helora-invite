export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  /** Tombol konfirmasi berwarna merah untuk aksi destruktif. */
  danger?: boolean
}

let resolver: ((value: boolean) => void) | null = null

export function useConfirm() {
  const options = useState<ConfirmOptions | null>('confirm:options', () => null)

  function confirm(opts: ConfirmOptions): Promise<boolean> {
    resolver?.(false)
    options.value = opts
    return new Promise<boolean>((resolve) => (resolver = resolve))
  }
  function settle(value: boolean) {
    resolver?.(value)
    resolver = null
    options.value = null
  }
  return { options, confirm, settle }
}
