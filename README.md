# Campus Lost and Found Portal

A student project with HTML, CSS and JavaScript frontend, Node.js/Express backend, and MongoDB database.

## Features
- Register and login with hashed passwords and JWT authentication
- Report lost or found items
- Browse and search reports by item name, category or location
- Submit claims for reported items
- Admin-only claim approval/rejection API
- Personal dashboard for reports and claims

## Requirements
- Node.js LTS
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- VS Code (recommended)

## Setup on Windows
1. Install Node.js LTS from https://nodejs.org/
2. Install/start MongoDB locally, or create a free MongoDB Atlas database.
3. Open this project folder in VS Code.
4. In terminal run:
   ```powershell
   cd backend
   npm install
   copy .env.example .env
   ```
5. Open `backend/.env` and set `MONGO_URI`. Keep a long random value for `JWT_SECRET`.
6. Start the application:
   ```powershell
   npm start
   ```
7. Open http://localhost:3000

## Make an admin account
Register normally. To promote that account, open MongoDB Compass or mongosh, select database `campus_lost_found`, collection `users`, and change that user's `role` field from `user` to `admin`. Do not expose admin registration publicly.

## API endpoints
| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | /api/auth/register | Create account | No |
| POST | /api/auth/login | Login | No |
| GET | /api/items | List/search items | No |
| GET | /api/items/:id | Get one item | No |
| GET | /api/items/mine | My reports | Yes |
| POST | /api/items | Create report | Yes |
| POST | /api/claims | Submit claim | Yes |
| GET | /api/claims/mine | My submitted/received claims | Yes |
| PATCH | /api/claims/:id/status | Approve/reject claim | Admin |
| GET | /api/health | API health check | No |

For protected routes, send `Authorization: Bearer YOUR_TOKEN`.

## Important notes
- `backend/.env` contains private credentials and must never be committed to GitHub.
- This is a starter academic project. Test it with your own MongoDB instance and review the code before deployment.
- Admin approval is protected by the admin role. Create an admin by changing the role in the database as described above.
