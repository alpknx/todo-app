# To-Do List — Nuxt 3 + MSW

A full-featured to-do list application built with Nuxt 3, Vue 3 Composition API, TypeScript, Tailwind CSS, and MSW (Mock Service Worker) as the backend mock layer. No real backend required.

## Prerequisites

- **Node.js** >= 18
- **npm** >= 9

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Initialize MSW service worker (first time only)
npx msw init public/ --save

# 3. Start development server
npm run dev
```

The app will be available at `http://localhost:3000`.

## Test Credentials

| Role  | Email              | Password |
|-------|--------------------|----------|
| Admin | admin@test.com     | 123456   |
| User  | user@test.com      | 123456   |

## Features

- **Authentication** — login/logout with token stored in localStorage
- **CRUD** — create, read, update, and delete tasks
- **Role-based access** — admin can edit/delete any task; regular users can only manage their own
- **Filtering** — tabs for All / Active / Completed tasks
- **Sorting** — by due date (ascending/descending)
- **Search** — filter tasks by title and description with 300ms debounce
- **Pagination** — 5 tasks per page
- **Validation** — required fields enforced on login and task forms
- **Error handling** — user-visible messages for 401, 403, 404, and server errors
- **Toast notifications** — success feedback on create, update, and delete
- **Loading states** — spinners during all API requests

## Project Structure

```
src/
├── mocks/
│   ├── browser.ts                 # MSW worker setup
│   ├── handlers/
│   │   ├── auth.handlers.ts       # POST /api/auth/login
│   │   └── tasks.handlers.ts      # GET, POST, PUT, DELETE /api/tasks
│   ├── data/
│   │   ├── users.data.ts          # Mock users
│   │   └── tasks.data.ts          # Mock tasks
│   └── utils/
│       └── auth.ts                # Bearer token parser
├── plugins/
│   ├── msw.client.ts              # MSW initialization (dev only)
│   └── axios.ts                   # Axios instance with interceptors
├── composables/
│   ├── useAuth.ts                 # Authentication state and actions
│   └── useTasks.ts                # Task CRUD state and actions
├── middleware/
│   └── auth.ts                    # Route guard — redirects to /login
└── pages/
    ├── login.vue                  # Login page
    └── index.vue                  # Task list page (protected)
```

## API Endpoints (mocked by MSW)

| Method | Endpoint           | Auth    | Description                     |
|--------|--------------------|---------|---------------------------------|
| POST   | /api/auth/login    | —       | Login, returns `{ token, user }`|
| GET    | /api/tasks         | Bearer  | Get all tasks                   |
| POST   | /api/tasks         | Bearer  | Create a task                   |
| PUT    | /api/tasks/:id     | Bearer  | Update a task (owner or admin)  |
| DELETE | /api/tasks/:id     | Bearer  | Delete a task (owner or admin)  |

## Tech Stack

- **Nuxt 3** — framework
- **Vue 3** — Composition API with `<script setup>`
- **TypeScript**
- **Tailwind CSS** — styling
- **Axios** — HTTP client
- **MSW 1.x** — API mocking (client-side, dev mode only)

## Other Commands

```bash
# Production build
npm run build

# Preview production build
npm run preview
```
