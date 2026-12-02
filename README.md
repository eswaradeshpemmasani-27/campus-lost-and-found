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
- MongoDB Atlas or local MongoDB
- VS Code (recommended)

## Setup on Windows

1. Open the project folder in VS Code.
2. Open the terminal and run:

   ```powershell
   cd backend
   npm install
   copy .env.example .env
   ```

3. Open `backend/.env` and configure `MONGO_URI` and `JWT_SECRET`.
4. Start the application:

   ```powershell
   npm start
   ```

5. Open http://localhost:3000

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register |
| POST | /api/auth/  login | Login |
| GET | /api/items | List/search items |
| GET | /api/items/:id | Get one item |
| GET | /api/items/mine | My reports |
| POST | /api/items | Create report |
| POST | /api/claims | Submit claim |
| GET | /api/claims/mine | View claims |
| PATCH | /api/claims/:id/status | Approve/reject claim |
| GET | /api/health | Health check |

## Important Notes
- Never upload `backend/.env` or expose database credentials.
- Protected routes require a JWT Bearer token.
- Admin approval is restricted to users with the admin role.
- This is an academic project. Review configuration and security before deployment.