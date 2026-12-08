declare module '#app' {
  interface PageMeta {
    /** Permission yang dibutuhkan untuk membuka halaman (pengecekan UI; server tetap otoritatif). */
    permission?: string
  }
}
export {}
