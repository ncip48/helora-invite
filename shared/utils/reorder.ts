/** Pindahkan elemen dari indeks `from` ke indeks `to` (hasil array baru; input tidak diubah). */
export function moveItem<T>(arr: readonly T[], from: number, to: number): T[] {
  const out = [...arr]
  if (from === to || from < 0 || to < 0 || from >= out.length || to >= out.length) return out
  const [item] = out.splice(from, 1)
  out.splice(to, 0, item as T)
  return out
}
