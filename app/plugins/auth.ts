/** Muat sesi saat aplikasi start (SSR + client). Halaman undangan publik tidak memerlukannya. */
export default defineNuxtPlugin(async () => {
  const { user } = useAuth()
  if (user.value) return
  if (useRequestURL().pathname.startsWith('/i/')) return
  try {
    user.value = await useRequestFetch()('/api/auth/me')
  } catch {
    user.value = null
  }
})
