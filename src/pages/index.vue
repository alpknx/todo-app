<script setup lang="ts">
import type { Task } from '~/mocks/data/tasks.data'

definePageMeta({ middleware: 'auth' })

const { user, logout, isAdmin } = useAuth()
const { tasks, loading, error, fetchTasks, createTask, updateTask, deleteTask } = useTasks()

const activeTab = ref<'all' | 'active' | 'completed'>('all')
const sortDir = ref<'asc' | 'desc'>('asc')
const searchQuery = ref('')
const searchDebounced = ref('')
let debounceTimer: ReturnType<typeof setTimeout>

watch(searchQuery, (val) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => { searchDebounced.value = val }, 300)
})

const currentPage = ref(1)
const perPage = 5

const filteredTasks = computed(() => {
  let result = [...tasks.value]

  if (searchDebounced.value) {
    const q = searchDebounced.value.toLowerCase()
    result = result.filter(t => t.Title.toLowerCase().includes(q) || t.Description.toLowerCase().includes(q))
  }

  if (activeTab.value === 'active') result = result.filter(t => !t.IsCompleted)
  else if (activeTab.value === 'completed') result = result.filter(t => t.IsCompleted)

  result.sort((a, b) => {
    const cmp = a.DueDate.localeCompare(b.DueDate)
    return sortDir.value === 'asc' ? cmp : -cmp
  })

  return result
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredTasks.value.length / perPage)))
const paginatedTasks = computed(() => {
  const start = (currentPage.value - 1) * perPage
  return filteredTasks.value.slice(start, start + perPage)
})

watch([activeTab, searchDebounced], () => { currentPage.value = 1 })

// Modal state
const showModal = ref(false)
const editingTask = ref<Task | null>(null)
const modalForm = reactive({ Title: '', Description: '', DueDate: '', IsCompleted: false })
const modalLoading = ref(false)
const modalError = ref('')

const openCreate = () => {
  editingTask.value = null
  Object.assign(modalForm, { Title: '', Description: '', DueDate: '', IsCompleted: false })
  modalError.value = ''
  showModal.value = true
}

const openEdit = (task: Task) => {
  editingTask.value = task
  Object.assign(modalForm, { Title: task.Title, Description: task.Description, DueDate: task.DueDate, IsCompleted: task.IsCompleted })
  modalError.value = ''
  showModal.value = true
}

const saveTask = async () => {
  modalError.value = ''
  if (!modalForm.Title.trim()) { modalError.value = 'Название обязательно'; return }
  if (!modalForm.DueDate) { modalError.value = 'Дата обязательна'; return }
  modalLoading.value = true
  try {
    if (editingTask.value) {
      await updateTask(editingTask.value.Id, { ...modalForm })
    } else {
      await createTask({ Title: modalForm.Title, Description: modalForm.Description, DueDate: modalForm.DueDate })
    }
    showModal.value = false
    toast.value = editingTask.value ? 'Задача обновлена!' : 'Задача успешно добавлена!'
    showToast.value = true
    setTimeout(() => { showToast.value = false }, 3000)
  } catch (e: any) {
    const status = e.response?.status
    if (status === 403) modalError.value = 'Нет доступа'
    else if (status === 404) modalError.value = 'Задача не найдена'
    else modalError.value = 'Ошибка сервера, попробуйте позже'
  } finally {
    modalLoading.value = false
  }
}

const handleDelete = async (task: Task) => {
  if (!confirm(`Удалить задачу "${task.Title}"?`)) return
  try {
    await deleteTask(task.Id)
    toast.value = 'Задача удалена'
    showToast.value = true
    setTimeout(() => { showToast.value = false }, 3000)
  } catch (e: any) {
    const status = e.response?.status
    if (status === 403) alert('Нет доступа')
    else if (status === 404) alert('Задача не найдена')
    else alert('Ошибка сервера, попробуйте позже')
  }
}

const toggleComplete = async (task: Task) => {
  try {
    await updateTask(task.Id, { IsCompleted: !task.IsCompleted })
  } catch {
    // silently fail for unauthorized toggles
  }
}

const canEdit = (task: Task) => user.value?.id === task.OwnerId || isAdmin.value

const getDueBadge = (date: string) => {
  const today = new Date().toISOString().slice(0, 10)
  if (date === today) return { text: 'Сегодня', cls: 'bg-orange-100 text-orange-700' }
  if (date < today) return { text: 'Просрочено', cls: 'bg-red-100 text-red-700' }
  const diff = Math.ceil((new Date(date).getTime() - new Date(today).getTime()) / 86400000)
  if (diff <= 3) return { text: `${diff} дн.`, cls: 'bg-yellow-100 text-yellow-700' }
  return { text: date, cls: 'bg-gray-100 text-gray-600' }
}

// Toast
const showToast = ref(false)
const toast = ref('')

onMounted(fetchTasks)
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm border-b">
      <div class="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <h1 class="text-xl font-bold text-gray-800">To-Do List</h1>
        <div class="flex items-center gap-3">
          <span class="text-sm text-gray-600">{{ user?.email }}</span>
          <span
            class="text-xs px-2 py-0.5 rounded-full font-medium"
            :class="isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'"
          >
            {{ user?.role }}
          </span>
          <button
            @click="logout"
            class="text-sm text-gray-500 hover:text-red-600 transition"
          >
            Выйти
          </button>
        </div>
      </div>
    </header>

    <!-- Main -->
    <main class="max-w-5xl mx-auto px-4 py-6">
      <!-- Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div class="flex items-center gap-2">
          <button
            @click="openCreate"
            class="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition"
          >
            ＋ Добавить задачу
          </button>
          <button
            @click="sortDir = sortDir === 'asc' ? 'desc' : 'asc'"
            class="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 transition"
          >
            Дата {{ sortDir === 'asc' ? '↑' : '↓' }}
          </button>
        </div>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Поиск задач..."
          class="px-4 py-2 border rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
        />
      </div>

      <!-- Tabs -->
      <div class="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
        <button
          v-for="tab in (['all', 'active', 'completed'] as const)"
          :key="tab"
          @click="activeTab = tab"
          class="px-4 py-1.5 text-sm rounded-md transition"
          :class="activeTab === tab ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'"
        >
          {{ tab === 'all' ? 'Все' : tab === 'active' ? 'Активные' : 'Выполненные' }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="flex justify-center py-12">
        <svg class="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
        {{ error }}
      </div>

      <!-- Empty state -->
      <div v-else-if="filteredTasks.length === 0" class="text-center py-12 text-gray-400">
        <p class="text-lg">Нет задач</p>
        <p class="text-sm mt-1">{{ activeTab !== 'all' ? 'Попробуйте другой фильтр' : 'Создайте первую задачу' }}</p>
      </div>

      <!-- Task list -->
      <div v-else class="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table class="w-full">
          <thead class="bg-gray-50 border-b">
            <tr>
              <th class="w-10 px-4 py-3"></th>
              <th class="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Название</th>
              <th class="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Срок</th>
              <th class="text-right text-xs font-medium text-gray-500 uppercase px-4 py-3">Действия</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            <tr
              v-for="task in paginatedTasks"
              :key="task.Id"
              class="hover:bg-gray-50 transition"
              :class="{ 'opacity-60': task.IsCompleted }"
            >
              <td class="px-4 py-3">
                <input
                  type="checkbox"
                  :checked="task.IsCompleted"
                  @change="toggleComplete(task)"
                  :disabled="!canEdit(task)"
                  class="rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-40"
                />
              </td>
              <td class="px-4 py-3">
                <p class="text-sm font-medium text-gray-800" :class="{ 'line-through': task.IsCompleted }">
                  {{ task.Title }}
                </p>
                <p v-if="task.Description" class="text-xs text-gray-400 mt-0.5">{{ task.Description }}</p>
              </td>
              <td class="px-4 py-3">
                <span
                  class="text-xs px-2 py-1 rounded-full font-medium"
                  :class="getDueBadge(task.DueDate).cls"
                >
                  {{ getDueBadge(task.DueDate).text }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <template v-if="canEdit(task)">
                  <button
                    @click="openEdit(task)"
                    class="text-sm text-blue-600 hover:text-blue-800 mr-3"
                  >
                    Изменить
                  </button>
                  <button
                    @click="handleDelete(task)"
                    class="text-sm text-red-500 hover:text-red-700"
                  >
                    Удалить
                  </button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="flex justify-center gap-1 mt-4">
        <button
          v-for="page in totalPages"
          :key="page"
          @click="currentPage = page"
          class="w-8 h-8 text-sm rounded-lg transition"
          :class="currentPage === page ? 'bg-blue-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'"
        >
          {{ page }}
        </button>
      </div>
    </main>

    <!-- Modal -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 z-50 flex items-center justify-center"
      >
        <div class="absolute inset-0 bg-black/40" @click="showModal = false" />
        <div class="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-lg mx-4">
          <h2 class="text-lg font-bold mb-4">
            {{ editingTask ? 'Редактировать задачу' : 'Новая задача' }}
          </h2>

          <div v-if="modalError" class="mb-3 p-2 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
            {{ modalError }}
          </div>

          <form @submit.prevent="saveTask" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input
                v-model="modalForm.Title"
                type="text"
                class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                placeholder="Введите название"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <textarea
                v-model="modalForm.Description"
                rows="3"
                class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                placeholder="Описание задачи"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Срок выполнения *</label>
              <input
                v-model="modalForm.DueDate"
                type="date"
                class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
            <div v-if="editingTask" class="flex items-center gap-2">
              <input
                v-model="modalForm.IsCompleted"
                type="checkbox"
                id="modal-completed"
                class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label for="modal-completed" class="text-sm text-gray-600">Выполнено</label>
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                @click="showModal = false"
                class="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50 transition"
              >
                Отмена
              </button>
              <button
                type="submit"
                :disabled="modalLoading"
                class="px-4 py-2 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                <svg v-if="modalLoading" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {{ editingTask ? 'Сохранить' : 'Создать' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Toast -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-2 opacity-0"
      >
        <div
          v-if="showToast"
          class="fixed bottom-6 right-6 z-50 px-4 py-3 bg-green-600 text-white text-sm font-medium rounded-lg shadow-lg"
        >
          {{ toast }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
