import type { Task } from '~/mocks/data/tasks.data'

export const useTasks = () => {
  const { $api } = useNuxtApp()
  const api = $api as any
  const tasks = ref<Task[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchTasks = async () => {
    loading.value = true
    error.value = null
    try {
      const { data } = await api.get('/tasks')
      tasks.value = data.data
    } catch (e: any) {
      error.value = e.response?.data?.message || 'Ошибка загрузки задач'
    } finally {
      loading.value = false
    }
  }

  const createTask = async (payload: Pick<Task, 'Title' | 'Description' | 'DueDate'>) => {
    const { data } = await api.post('/tasks', payload)
    tasks.value.push(data)
    return data
  }

  const updateTask = async (id: number, payload: Partial<Task>) => {
    const { data } = await api.put(`/tasks/${id}`, payload)
    const idx = tasks.value.findIndex(t => t.Id === id)
    if (idx !== -1) tasks.value[idx] = data
    return data
  }

  const deleteTask = async (id: number) => {
    await api.delete(`/tasks/${id}`)
    tasks.value = tasks.value.filter(t => t.Id !== id)
  }

  return { tasks, loading, error, fetchTasks, createTask, updateTask, deleteTask }
}
