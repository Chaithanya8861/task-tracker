# Mini Task & Workflow Tracker

A role-based task management system, built as a small ERP module. An **Admin** (team lead) creates and assigns tasks, and **Members** (interns or employees) update their progress. The dashboard shows task counts and supports filtering.

## Live Demo

| | Link |
|---|---|
| **Web app (Vercel)** | https://task-tracker-omega-seven-58.vercel.app |
| **API (Render)** | https://task-tracker-ckis.onrender.com |

> **Note:** The backend is hosted on a free plan and sleeps after about 15 minutes of inactivity. The first request after a break can take up to a minute while it wakes up. Please wait and try again if the first login is slow.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123` |
| Member | `member@example.com` | `Admin@123` |

These are throwaway demo accounts for evaluation only.

## Tech Stack

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React 19 (Vite), React Router, Axios | Vercel |
| Backend | Node.js, Express | Render |
| Database | MySQL-compatible (XAMPP locally, TiDB Cloud in production) | TiDB Cloud |
| Authentication | JWT, bcryptjs | - |

## Features

### Authentication
- Sign up with name, email and password (validated on the frontend and backend)
- Login and logout using JWT
- Passwords are hashed with bcrypt and never stored in plain text
- Expired or invalid tokens automatically log the user out
- Protected routes: visiting `/dashboard` while logged out redirects to the login page

### Roles and permissions
| Capability | Admin | Member |
|---|---|---|
| Create tasks | Yes | No |
| View tasks | All tasks | Only tasks assigned to them |
| Edit task details | Yes | No |
| Update task status | Yes | Yes, only on their own tasks |
| Delete tasks | Yes | No |
| List members for assignment | Yes | No |

Permissions are enforced on the **backend** with middleware. Hiding buttons in the UI is only for convenience.

New signups are always created as **Members**. The first Admin is created directly in the database, so nobody can sign up as an Admin.

### Task management (CRUD)
Each task has a title, description, priority (Low, Medium or High), due date, assignee and status (Pending, In Progress or Completed). Overdue tasks are highlighted.

### Dashboard and filtering
- Summary cards: Total, Completed, Pending and In Progress
- Filter by status and by priority, with a Clear button
- Responsive layout for desktop and mobile

## Screenshots

### 1. Signup
![Signup](screenshots/01-signup.png)

### 2. Login
![Login](screenshots/02-login.png)

### 3. Login validation error
![Login error](screenshots/03-login-error.png)

### 4. Admin dashboard (counts, filters, task list)
![Admin dashboard](screenshots/04-admin-dashboard.png)

### 5. Create task
![Create task](screenshots/05-create-task.png)

### 6. Edit task
![Edit task](screenshots/06-edit-task.png)

### 7. Filter by status and priority
![Filters](screenshots/07-filters.png)

### 8. Member dashboard (only assigned tasks, status update)
![Member dashboard](screenshots/08-member-dashboard.png)

### 9. Database: hashed passwords
![Users table](screenshots/09-database-users.png)

## Project Structure

```
task-tracker/
├── client/                      # React frontend (Vite)
│   ├── src/
│   │   ├── api.js               # Axios instance, attaches the JWT, handles 401
│   │   ├── App.jsx              # Routes and protected route
│   │   ├── main.jsx
│   │   ├── index.css
│   │   ├── context/AuthContext.jsx
│   │   ├── components/TaskForm.jsx
│   │   └── pages/
│   │       ├── Login.jsx
│   │       ├── Signup.jsx
│   │       └── Dashboard.jsx
│   └── vercel.json              # SPA rewrite so refreshing a route doesn't 404
├── server/                      # Express backend
│   ├── config/db.js             # MySQL connection pool
│   ├── middleware/auth.js       # protect and adminOnly
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── taskRoutes.js
│   │   └── userRoutes.js
│   ├── server.js
│   └── .env.example
├── screenshots/
├── database.sql
└── README.md
```

## Database Schema

**users**

| Field | Type | Purpose |
|---|---|---|
| user_id | INT, PK, auto increment | Unique ID |
| name | VARCHAR(100) | User name |
| email | VARCHAR(150), unique | Login email |
| password | VARCHAR(255) | bcrypt hash |
| role | ENUM('Admin','Member') | Access level |
| created_at | TIMESTAMP | Created time |

**tasks**

| Field | Type | Purpose |
|---|---|---|
| task_id | INT, PK, auto increment | Unique ID |
| title | VARCHAR(200) | Task name |
| description | TEXT | Details |
| priority | ENUM('Low','Medium','High') | Priority |
| due_date | DATE | Deadline |
| assigned_to | INT, FK to users.user_id | Assignee (set to NULL if the user is deleted) |
| status | ENUM('Pending','In Progress','Completed') | Progress |
| created_by | INT, FK to users.user_id | Admin who created it |

## API Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | Health check |
| POST | `/api/auth/signup` | Public | Register a Member |
| POST | `/api/auth/login` | Public | Login, returns a JWT and the user |
| GET | `/api/users` | Admin | List Members for the "Assign to" dropdown |
| POST | `/api/tasks` | Admin | Create a task |
| GET | `/api/tasks?status=&priority=` | Admin: all, Member: own | List tasks with optional filters |
| GET | `/api/tasks/:id` | Admin or assignee | Get one task |
| PUT | `/api/tasks/:id` | Admin: all fields, Member: status of own task | Update a task |
| DELETE | `/api/tasks/:id` | Admin | Delete a task |

Protected requests need the header `Authorization: Bearer <token>`.

Error codes: `400` validation error, `401` not authenticated, `403` not allowed, `404` not found, `409` email already registered, `500` server error.

## Run Locally

### Prerequisites
- Node.js 18 or higher
- XAMPP (MySQL) or any MySQL server

### 1. Database
1. Start **MySQL** in XAMPP.
2. Open `http://localhost/phpmyadmin`, go to the **SQL** tab, paste the contents of `database.sql`, and click **Go**.

### 2. Backend
```bash
cd server
npm install
```
Create `server/.env` (see `.env.example`):
```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=task_tracker
JWT_SECRET=change_this_to_a_long_random_string
```
Start it:
```bash
node server.js
```

### 3. Frontend
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. The frontend calls `http://localhost:5000/api` by default.

### 4. Create the first Admin
Sign up normally, then run this in phpMyAdmin:
```sql
UPDATE users SET role = 'Admin' WHERE email = 'your@email.com';
```
Log out and log in again, because the role is stored in the token at login.

## Deployment (all free tiers)

```
Browser -> Vercel (React) -> Render (Express API) -> TiDB Cloud (MySQL)
```

### Changes made to prepare for deployment
| File | Change | Why |
|---|---|---|
| `server/config/db.js` | Added `port`, `ssl` (controlled by `DB_SSL`) and `dateStrings: true` | Hosted databases use a custom port and require SSL. Dates are returned as plain `YYYY-MM-DD` text. |
| `server/server.js` | Uses `process.env.PORT`, optional `CLIENT_URL` for CORS, and a `/` health route | Render assigns the port. The health route confirms the API is up. |
| `server/package.json` | Added `"start": "node server.js"` | Render runs `npm start`. |
| `client/src/api.js` | `baseURL` reads `VITE_API_URL`, falling back to localhost. Added a 401 interceptor. | The live frontend must call the Render API. |
| `client/vercel.json` | Rewrites every path to `index.html` | Refreshing `/dashboard` on Vercel would otherwise return a 404. |
| `database.sql` | Tables created as `task_tracker.<table>` on TiDB | The TiDB editor doesn't keep a default database between queries. |

### 1. Database: TiDB Cloud (free Starter plan)
1. Create a Starter cluster and open the **SQL Editor**.
2. Run `CREATE DATABASE IF NOT EXISTS task_tracker;`, then create the tables with the `task_tracker.` prefix (`CREATE TABLE task_tracker.users (...)`).
3. Open **Connect** and copy the host, port (usually 4000), user (with its prefix) and password.
4. Create the first Admin by inserting a user with a bcrypt hash:
   ```bash
   node -e "console.log(require('bcryptjs').hashSync('YourPassword', 10))"
   ```
   ```sql
   INSERT INTO task_tracker.users (name, email, password, role)
   VALUES ('Admin', 'admin@example.com', '<hash>', 'Admin');
   ```

### 2. Backend: Render (Free web service)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance type:** Free
- **Environment variables:**

| Key | Value |
|---|---|
| `DB_HOST` | TiDB host |
| `DB_PORT` | TiDB port (usually `4000`) |
| `DB_USER` | TiDB user, with prefix |
| `DB_PASSWORD` | TiDB password |
| `DB_NAME` | `task_tracker` |
| `DB_SSL` | `true` |
| `JWT_SECRET` | a long random string |
| `CLIENT_URL` | *(optional)* the Vercel URL, to restrict CORS to the frontend |

### 3. Frontend: Vercel (Hobby plan)
- **Root Directory:** `client`
- **Framework preset:** Vite
- **Environment variable:** `VITE_API_URL` = `https://task-tracker-ckis.onrender.com/api`

Vite reads `VITE_API_URL` at build time, so after changing it you must **redeploy** the frontend.

## Security
- Passwords are hashed with bcrypt (10 salt rounds).
- JWTs expire after 1 day.
- SQL queries are parameterized (`?` placeholders) to prevent SQL injection.
- Roles are enforced in backend middleware (`protect`, `adminOnly`) and in the route logic.
- Signup can only create Members, and a Member can only change the status of their own tasks.
- Secrets live in environment variables, and `.env` is excluded from Git.

## Troubleshooting

| Problem | Fix |
|---|---|
| First live request is very slow | The free Render server is waking up. Wait about a minute. |
| Login or signup does nothing on the live site | Check that `VITE_API_URL` ends with `/api`, then redeploy on Vercel. |
| CORS error in the browser console | `CLIENT_URL` on Render must exactly match the Vercel URL, with no trailing slash. |
| Requests hang locally | Stop old Node processes with `taskkill /F /IM node.exe`, then restart the server. |
| "Assign to" dropdown is empty | Create at least one Member account. |
| Admin buttons are missing after promotion | Log out and log in again to get a new token. |
| `npm install` fails with `ENOSPC` | Free up disk space, or point the npm cache to another drive with `npm config set cache D:\npm-cache`. |

## Author

**Chaithanya**: Full Stack Development internship assignment.
Repository: https://github.com/Chaithanya8861/task-tracker