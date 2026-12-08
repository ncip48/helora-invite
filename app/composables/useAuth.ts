import type { AuthUser } from '#shared/types/auth'

/**
 * State auth di client. Hanya cerminan dari server: keputusan akses selalu diambil di server.
 * `can()` dipakai untuk visibilitas UI, bukan sebagai mekanisme keamanan.
 */
export function useAuth() {
  const user = useState<AuthUser | null>('auth:user', () => null)

  const isLoggedIn = computed(() => user.value !== null)
  const can = (permission?: string) => !permission || (user.value?.permissions.includes(permission) ?? false)

  async function login(payload: { email: string; password: string; remember?: boolean }) {
    user.value = await $fetch<AuthUser>('/api/auth/login', { method: 'POST', body: payload })
    return user.value
  }
  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/login')
  }
  return { user, isLoggedIn, can, login, logout }
}
