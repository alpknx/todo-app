<script setup lang="ts">
definePageMeta({ layout: false })

const { login, isAuthenticated } = useAuth()

const email = ref('')
const password = ref('')
const remember = ref(false)
const loading = ref(false)
const errorMsg = ref('')

onMounted(() => {
  if (isAuthenticated.value) navigateTo('/')
})

const onSubmit = async () => {
  errorMsg.value = ''
  if (!email.value.trim() || !password.value.trim()) {
    errorMsg.value = 'Заполните все поля'
    return
  }
  loading.value = true
  try {
    await login(email.value, password.value)
  } catch (e: any) {
    errorMsg.value = e.response?.status === 401
      ? 'Неверный email или пароль'
      : 'Ошибка сервера, попробуйте позже'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100">
    <div class="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
      <h1 class="text-2xl font-bold text-center mb-6">Вход в систему</h1>

      <div
        v-if="errorMsg"
        class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm"
      >
        {{ errorMsg }}
      </div>

      <form @submit.prevent="onSubmit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            placeholder="admin@test.com"
            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Пароль</label>
          <input
            v-model="password"
            type="password"
            placeholder="••••••"
            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
          />
        </div>

        <div class="flex items-center gap-2">
          <input
            v-model="remember"
            type="checkbox"
            id="remember"
            class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label for="remember" class="text-sm text-gray-600">Запомнить меня</label>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          <svg
            v-if="loading"
            class="animate-spin h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          {{ loading ? 'Вход...' : 'Войти' }}
        </button>
      </form>

      <p class="mt-6 text-xs text-gray-400 text-center">
        Тестовые аккаунты: admin@test.com / user@test.com (пароль: 123456)
      </p>
    </div>
  </div>
</template>
