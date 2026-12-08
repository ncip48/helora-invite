const AUTH_PAGES = ['/login', '/register', '/forgot-password', '/reset-password']

export default defineNuxtRouteMiddleware((to) => {
  const path = to.path
  if (path === '/' || path.startsWith('/i/') || path.startsWith('/dev/')) return

  const { user } = useAuth()
  const isAuthPage = AUTH_PAGES.includes(path)

  if (!user.value) return isAuthPage ? undefined : navigateTo('/login')
  if (isAuthPage) return navigateTo(user.value.activeRole ? '/dashboard' : '/select-role')
  if (!user.value.activeRole && path !== '/select-role') return navigateTo('/select-role')

  // Pengecekan UI saja; API tetap memeriksa permission di server.
  const required = to.meta.permission as string | undefined
  if (required && !user.value.permissions.includes(required)) {
    return abortNavigation(createError({ statusCode: 403, statusMessage: 'Anda tidak memiliki akses ke halaman ini.' }))
  }
})
