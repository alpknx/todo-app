import { rest } from 'msw'
import { tasks } from '../data/tasks.data'
import type { Task } from '../data/tasks.data'
import { getUserFromAuthHeader } from '../utils/auth'

let lastId = tasks.length

export const taskHandlers = [
  rest.get('/api/tasks', (req, res, ctx) => {
    const user = getUserFromAuthHeader(req.headers.get('authorization') || undefined)
    if (!user) return res(ctx.status(401))
    return res(ctx.delay(300), ctx.json({ data: tasks }))
  }),

  rest.post('/api/tasks', async (req, res, ctx) => {
    const user = getUserFromAuthHeader(req.headers.get('authorization') || undefined)
    if (!user) return res(ctx.status(401))

    const body = await req.json()
    const task: Task = {
      Id: ++lastId,
      Title: body.Title,
      Description: body.Description || '',
      DueDate: body.DueDate,
      IsCompleted: false,
      OwnerId: user.id,
    }

    tasks.push(task)
    return res(ctx.status(201), ctx.json(task))
  }),

  rest.put('/api/tasks/:id', async (req, res, ctx) => {
    const user = getUserFromAuthHeader(req.headers.get('authorization') || undefined)
    if (!user) return res(ctx.status(401))

    const taskId = Number(req.params.id)
    const taskIndex = tasks.findIndex(t => t.Id === taskId)
    if (taskIndex === -1) return res(ctx.status(404), ctx.json({ message: 'Task not found' }))

    const task = tasks[taskIndex]
    if (task.OwnerId !== user.id && user.role !== 'admin') {
      return res(ctx.status(403), ctx.json({ message: 'Forbidden' }))
    }

    const body = await req.json()
    tasks[taskIndex] = { ...task, ...body, Id: taskId, OwnerId: task.OwnerId }
    return res(ctx.delay(300), ctx.json(tasks[taskIndex]))
  }),

  rest.delete('/api/tasks/:id', (req, res, ctx) => {
    const user = getUserFromAuthHeader(req.headers.get('authorization') || undefined)
    if (!user) return res(ctx.status(401))

    const taskId = Number(req.params.id)
    const taskIndex = tasks.findIndex(t => t.Id === taskId)
    if (taskIndex === -1) return res(ctx.status(404), ctx.json({ message: 'Task not found' }))

    const task = tasks[taskIndex]
    if (task.OwnerId !== user.id && user.role !== 'admin') {
      return res(ctx.status(403), ctx.json({ message: 'Forbidden' }))
    }

    tasks.splice(taskIndex, 1)
    return res(ctx.delay(200), ctx.status(204))
  }),
]
