# Smart IT Helpdesk – Quick Start (Windows + VS Code)

Use `npm.cmd` instead of `npm` in PowerShell. Open the `smart-it-helpdesk` folder in VS Code, then open a terminal (Ctrl + `). Make sure the MySQL80 service is running.

## 1. Install everything (once)
```
npm.cmd run install-all
```

## 2. Create database tables + demo data (once)
```
npm.cmd run setup
```
It asks for your MySQL root password (the one you use in MySQL Workbench) and saves it automatically. It ends with "Database ready".
WARNING: this erases and recreates the helpdesk tables, so use it only for a fresh start.

## 3. Start the app (every time)
```
npm.cmd run dev
```
Wait for "MySQL connected OK", then open http://localhost:5173

## Demo logins (one-click buttons on the login page)
| Role | Email | Password |
|---|---|---|
| Admin | admin@helpdesk.com | admin123 |
| Staff (IT Desktop) | staff@helpdesk.com | staff123 |
| Staff (IT Network) | network@helpdesk.com | staff123 |
| Staff (Finance) | finance@helpdesk.com | staff123 |
| User | user@helpdesk.com | user123 |

## Modules
- Home: dashboard (admin/staff)
- Tickets: all tickets you can access, views by status, search, department and priority filters
- Auto-Detect & Smart Routing: Create Ticket defaults to Auto-Detect, analyzing the subject, description, and category to automatically route the ticket to the right department and navigate directly to that department section. Tickets that cannot be matched automatically go to the Unassigned queue.
- Departments (admin/staff): an Overview of every department, plus a separate section for each (IT Desktop Support, IT Network, IT Security, Finance, HR, Software & Applications, Facilities). Each section has only that department's tickets, stats, status tabs and its team. Staff see only their own department. New ticket there is pre-set to that department.
- Solutions: knowledge base with topic tree, Approved/Unapproved, Public/Private, likes, bulk Approve/Move/Delete (admin). Users see Approved + Public only.
- Users: admin sets roles and departments (the user must log out and in again to apply)

## Troubleshooting
- "Cannot reach the backend": run `npm.cmd run dev` from the main folder.
- "MySQL connection FAILED": run `npm.cmd run setup` again and enter the correct password.
- "Server error ... run setup": run `npm.cmd run setup`.

## Git
```
git init
git add .
git commit -m "Smart IT Helpdesk"
```
