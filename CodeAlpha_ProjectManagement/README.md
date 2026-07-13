# 🚀 TaskFlow — CodeAlpha_ProjectManagement

A premium, production-ready **Project Management Tool** — inspired by ClickUp, Trello, Asana, Monday.com, and Jira — built for **Task 3** of the CodeAlpha Full Stack Development Internship.

TaskFlow is a full MVC web application featuring Kanban boards with drag-and-drop, real-time collaboration via Socket.io, role-based authentication, a notification center, calendar view, global search, and a dedicated admin panel — all wrapped in a modern glassmorphism UI.

---

## ✨ Features

### Core (Required)
- ✅ **User Authentication** — register, login, logout, forgot-password UI, bcrypt password hashing, protected routes, role-based access (Admin / Manager / Member)
- ✅ **Group Projects** — create, edit, delete, invite/remove members, per-project roles
- ✅ **Project Boards** — Kanban board with customizable columns (To Do → In Progress → Review → Completed)
- ✅ **Task Cards** — priority, due date, labels, checklist, estimated hours, attachments
- ✅ **Assign Tasks** — assign one or more team members to any task
- ✅ **Comments** — threaded comments with `@username` mentions and timestamps
- ✅ **Backend** — full REST-style Express backend with MongoDB/Mongoose models for Users, Projects, Tasks, Comments, Notifications, Files, and Activity Logs

### Bonus
- ✅ **Real-Time Notifications** — Socket.io push notifications for assignments, comments, completions, and project updates
- ✅ **Real-Time Board Sync** — drag-and-drop task moves broadcast live to everyone viewing the board

### Extras that make this production-grade
- 📊 Analytics dashboard with Chart.js (task trends, priority breakdown)
- 🗓️ Calendar view (monthly grid + today's tasks)
- 🔍 Global search with filters (priority, status, assignee, due date)
- 🛡️ Separate Admin Panel (manage users, projects, tasks, system analytics)
- 🌗 Light/Dark mode
- 📱 Fully responsive (desktop, tablet, mobile)
- 🎨 Glassmorphism UI, soft shadows, rounded corners, smooth animations
- 🧩 Toasts, skeleton loading, empty states, 404/500 pages, floating action button, back-to-top button

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5, Vanilla JS, EJS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas + Mongoose |
| Auth | express-session, connect-mongo, bcryptjs |
| Uploads | Multer |
| Real-Time | Socket.io |
| Charts | Chart.js |
| Drag & Drop | SortableJS |

---

## 📁 Folder Structure

```
CodeAlpha_ProjectManagement/
├── config/            # Database connection
├── controllers/        # Business logic (MVC "C")
├── middleware/         # Auth guards, uploads, error handling
├── models/             # Mongoose schemas (MVC "M")
├── routes/             # Express route definitions
├── services/            # Notification + activity log services
├── sockets/             # Socket.io event handlers
├── utils/                # Helpers (catchAsync, seed script)
├── views/                # EJS templates (MVC "V")
│   ├── layouts/          # app / admin / auth / landing shells
│   ├── partials/          # sidebar, topbar, flash, scripts
│   ├── auth/, dashboard/, projects/, team/, calendar/, search/, admin/, errors/
├── public/               # Static assets (css, js, images)
├── uploads/              # User-uploaded avatars & attachments
├── app.js                # Application entry point
├── package.json
└── .env.example
```

---

## ⚙️ Installation

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd CodeAlpha_ProjectManagement
npm install
```

### 2. MongoDB Atlas Setup
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a user with a username/password.
3. Under **Network Access**, allow your IP (or `0.0.0.0/0` for development).
4. Copy your connection string — it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/codealpha_pm?retryWrites=true&w=majority
   ```

### 3. Environment Variables
Copy the example file and fill in your values:
```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `SESSION_SECRET` | Long random string for signing sessions |
| `PORT` | Port to run the server on (default `5000`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Used by the seed script to create your first admin |

### 4. Seed the Database (optional but recommended)
```bash
npm run seed
```
This creates an admin account and a demo project with sample tasks so you can explore the app immediately.

> Alternatively, just register — **the first user to register automatically becomes an Admin.**

### 5. Run the App
```bash
npm run dev     # with nodemon (auto-restart)
npm start       # production
```

Visit **http://localhost:5000** 🎉

---

## 🔑 Default Admin (after `npm run seed`)
```
Email:    admin@taskflow.com
Password: ChangeMe123!
```
⚠️ Change this password immediately in production.

---

## 🧪 NPM Scripts

| Command | Description |
|---|---|
| `npm start` | Run the app in production mode |
| `npm run dev` | Run with nodemon for local development |
| `npm run seed` | Seed the database with an admin user and demo data |

---

## 🔒 Security Notes

- Passwords are hashed with **bcrypt** (12 salt rounds) and never returned in API responses.
- Sessions are stored server-side in MongoDB via `connect-mongo`, not in client-readable cookies.
- All sensitive routes are protected by `ensureAuthenticated` / `ensureRole` / `ensureAdmin` middleware.
- File uploads are restricted by type and size (`middleware/upload.js`).
- `.env` is git-ignored — never commit real credentials.

---

## 🚧 Future Improvements

- Email delivery for password resets and invitations (currently UI-only demo)
- Recurring tasks and task dependencies
- Time tracking with start/stop timers
- Gantt chart view
- Public API with JWT for third-party integrations
- Automated test suite (Jest + Supertest)
- Dockerized deployment

---

## 📸 Screenshots

> Add screenshots of the Landing Page, Dashboard, Kanban Board, and Admin Panel here after running the app locally.

```
/screenshots/landing.png
/screenshots/dashboard.png
/screenshots/kanban-board.png
/screenshots/admin-panel.png
```

---

## 📄 License

MIT — built as part of the **CodeAlpha Full Stack Development Internship, Task 3**.
