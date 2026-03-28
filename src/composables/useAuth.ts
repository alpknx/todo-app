export const useAuth = () => {
  const { $api } = useNuxtApp()
  const user = useState<{ id: number; email: string; role: 'admin' | 'user' } | null>('auth:user', () => {
    if (import.meta.client) {
      const stored = localStorage.getItem('user')
      return stored ? JSON.parse(stored) : null
    }
    return null
  })

  const login = async (email: string, password: string) => {
    const { data } = await ($api as any).post('/auth/login', { email, password })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    user.value = data.user
    await navigateTo('/')
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    user.value = null
    navigateTo('/login')
  }

  const isAdmin = computed(() => user.value?.role === 'admin')
  const isAuthenticated = computed(() => !!user.value)

  return { user, login, logout, isAdmin, isAuthenticated }
}
