# Mini Task & Workflow Tracker

A role-based task management app. Admins create and assign tasks; Members update progress.

## Tech Stack
React (Vite) · Node.js + Express · MySQL · JWT · bcrypt

## Features
- Signup / login / logout with JWT authentication
- Roles: Admin and Member, enforced on the backend
- Task CRUD (title, description, priority, due date, assignee, status)
- Dashboard with task counts, plus status and priority filters
- Validation on both frontend and backend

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

## Setup
1. Start MySQL (XAMPP) and import `database.sql`.
2. Backend:
   ```
   cd server
   npm install
   ```
   Copy `.env.example` to `.env`, then run `node server.js`
3. Frontend:
   ```
   cd client
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

## Creating the first Admin
Sign up normally, then run this in phpMyAdmin:

`UPDATE users SET role='Admin' WHERE email='your@email.com';`

Then log in again.

## Roles
- **Admin:** create, edit, delete and assign tasks; sees all tasks
- **Member:** sees only their own tasks and can update only the status

## API
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| GET | /api/users | Admin |
| POST | /api/tasks | Admin |
| GET | /api/tasks?status=&priority= | Admin: all, Member: own |
| GET | /api/tasks/:id | Admin or assignee |
| PUT | /api/tasks/:id | Admin: all fields, Member: status of own task |
| DELETE | /api/tasks/:id | Admin |

## Database
`users(user_id, name, email, password, role)`
`tasks(task_id, title, description, priority, due_date, assigned_to, status, created_by)`