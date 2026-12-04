# Inventory System API

## Project Description

A backend API for managing inventory across categories and products. Users can create accounts, log in, and manage inventory items including creating, reading, updating, and deleting products and categories. The system includes authentication and authorization to ensure users can only access their own data.

See [PROJECT_PLAN.md](./PROJECT_PLAN.md) for the final application problem statement, MVP, acceptance criteria, data model, routes, API, milestones, and risks.

## Features

- **User Authentication**: Session-based login and logout
- **Role-Based Access**: Users and admin roles
- **Ownership-Based Access**: Users can only manage their own data
- **Product Management**: Full CRUD operations for inventory items
- **Category Management**: Organize products by categories
- **Error Handling**: Consistent JSON error responses with proper status codes

## Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: MySQL
- **Authentication**: Sessions with bcryptjs for password hashing
- **Other**: CORS, dotenv for environment management

## Setup Instructions

### Prerequisites
- Node.js (v20+)
- MySQL Server (v5.7+) running locally
  - **macOS**: Install via Homebrew: `brew install mysql` and `brew services start mysql`
  - **Linux**: Install via package manager
  - **Windows**: Download from [mysql.com](https://dev.mysql.com/downloads/mysql/)
- npm or yarn

**Note**: Before running the server, ensure MySQL is running!

### 1. Install Dependencies
```bash
npm install
npm install --prefix frontend
```

### 2. Create MySQL Database
Connect to MySQL and create the database:
```bash
mysql -u root -p
CREATE DATABASE inventory_system;
```

### 3. Create Tables
Load the database schema:
```bash
mysql -u root -p inventory_system < schema.sql
```
Or if MySQL allows passwordless root:
```bash
mysql -u root inventory_system < schema.sql
```

### 4. Configure Environment Variables
Update `.env` file with your MySQL credentials:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=inventory_system
SESSION_SECRET=your-secret-key-change-this
FRONTEND_ORIGINS=http://localhost:5173
SESSION_COOKIE_SAME_SITE=lax
PORT=3000
NODE_ENV=development
```

`SESSION_SECRET` is required; the server will not start without it. Keep it and database credentials in `.env`, never in frontend code or a public repository. Set `FRONTEND_ORIGINS` to the exact comma-separated frontend origins allowed to make credentialed requests. In production, use HTTPS; for a cross-site frontend set `SESSION_COOKIE_SAME_SITE=none` (which requires a secure cookie). Add CSRF protection before enabling cross-site session cookies for state-changing endpoints.

### 5. Run the Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The server will start on `http://localhost:3000`

## Running Tests

Jest is configured for unit and integration testing:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- __tests__/auth.test.js
```

Tests cover:
- User authentication (register, login, logout)
- Protected routes (401 unauthorized)
- Error handling (400, 401, 404, 500)
- Response format validation

## Development Progress

### Week 1 ✓
- [x] Project idea finalized (Inventory System)
- [x] Database schema designed (3 tables with relationships)
- [x] Express server basic setup
- [x] Folder structure created
- [x] Environment configuration

### Week 2 ✓
- [x] CRUD endpoints implementation (Products & Categories)
- [x] Database integration working
- [x] Authentication routes (register/login/logout)
- [x] Authorization middleware (ownership-based access)
- [x] All endpoints tested and verified

### Week 3 ✓
- [x] Role-based access control - Admin features
- [x] Unit testing with Jest
- [x] Screenshots and documentation
- [x] Final code quality review

## Database Schema

### Users Table
- `id` (INT, Primary Key)
- `username` (VARCHAR, Unique)
- `email` (VARCHAR, Unique)
- `password` (VARCHAR, Hashed)
- `role` (ENUM: 'user', 'admin')
- `created_at`, `updated_at` (Timestamps)

### Categories Table
- `id` (INT, Primary Key)
- `name` (VARCHAR)
- `description` (TEXT)
- `created_by` (INT, Foreign Key → users.id)
- `created_at`, `updated_at` (Timestamps)

### Products Table
- `id` (INT, Primary Key)
- `name` (VARCHAR)
- `description` (TEXT)
- `category_id` (INT, Foreign Key → categories.id)
- `quantity` (INT)
- `price` (DECIMAL)
- `created_by` (INT, Foreign Key → users.id)
- `created_at`, `updated_at` (Timestamps)

## API Endpoints (✓ Week 2 Complete)

### Authentication
- `POST /api/users/register` - Register a new user
- `POST /api/users/login` - Login user
- `POST /api/users/logout` - Logout user
- `GET /api/users/me` - Get the current authenticated user's session profile (401 if logged out)

`POST /api/users/login` accepts `{"username":"...","password":"..."}` and returns **200 OK** for valid credentials or **401 Unauthorized** for invalid credentials. The response sets an `HttpOnly` session cookie for subsequent requests.

### Products (Protected Routes)
- `GET /api/products` - Get all products for authenticated user
- `GET /api/products/:id` - Get specific product (ownership check)
- `POST /api/products` - Create new product (requires login)
- `PUT /api/products/:id` - Update product (ownership check)
- `DELETE /api/products/:id` - Delete product (ownership check)

### Categories (Protected Routes)
- `GET /api/categories` - Get all categories for authenticated user
- `GET /api/categories/:id` - Get specific category
- `POST /api/categories` - Create new category (requires login)
- `PUT /api/categories/:id` - Update category (ownership check)
- `DELETE /api/categories/:id` - Delete category (ownership check)

### Admin Routes (Admin Only - Requires Admin Role)
- `GET /api/admin/users` - Get all users in system
- `GET /api/admin/users/:id` - Get specific user details
- `PUT /api/admin/users/:id/promote` - Promote user to admin
- `PUT /api/admin/users/:id/demote` - Demote admin to user
- `DELETE /api/admin/users/:id` - Delete any user
- `GET /api/admin/products` - Get all products (all users)
- `GET /api/admin/categories` - Get all categories (all users)
- `GET /api/admin/dashboard/stats` - Get system statistics

## Error Handling

All errors return JSON responses with the following format:
```json
{
  "status": "error",
  "message": "Description of the error",
  "code": 400
}
```

### Status Codes
- `200` - Success
- `400` - Bad request
- `401` - Unauthorized (not logged in)
- `403` - Forbidden (not authorized to access)
- `404` - Not found
- `500` - Internal server error

## Project Structure
```
final-project/
├── routes/              # Route definitions (users, products, categories)
├── controllers/         # Business logic for each resource
├── middleware/          # Custom middleware (authentication checks)
├── db.js               # MySQL connection pool setup
├── server.js           # Express server configuration
├── schema.sql          # Database tables and relationships
├── .env                # Environment variables (not in git)
├── .gitignore          # Files to exclude from git
├── package.json        # Dependencies and scripts
├── TESTING.md          # Postman testing guide
├── README.md           # This file
└── screenshots/        # Screenshots for submission (Week 3)
```

## Testing

See [TESTING.md](TESTING.md) for comprehensive API endpoint testing guide using **Postman**.

### How Sessions Work
When a user logs in successfully:
1. Server creates a session and stores session ID in a cookie
2. Postman automatically saves this cookie
3. On subsequent requests, Postman sends the cookie with the request
4. Server validates the session and allows access to protected routes
5. Logging out destroys the session and clears the cookie

### Test Summary (Week 2)
✅ User Registration & Authentication
✅ User Login & Session Management
✅ User Logout
✅ Create Products (CRUD - Create)
✅ Read Products (CRUD - Read)
✅ Update Products (CRUD - Update)
✅ Delete Products (CRUD - Delete)
✅ Create Categories (CRUD - Create)
✅ Read Categories (CRUD - Read)
✅ Update Categories (CRUD - Update)
✅ Delete Categories (CRUD - Delete)
✅ Protected Routes (401 Unauthorized)
✅ Authorization Checks (403 Forbidden)
✅ 404 Not Found Errors
✅ Database Integration Verified

## Troubleshooting

### MySQL Connection Errors
**Error**: `ER_ACCESS_DENIED_FOR_USER`
- **Solution**: Check your MySQL password in `.env` matches your actual MySQL password
- Try: `mysql -u root -p` to verify credentials

**Error**: `ER_BAD_DB_ERROR` - Database doesn't exist
- **Solution**: Run step 2 and 3 of setup: Create database and load schema

### Server Won't Start
**Error**: `Port 3000 already in use`
- **Solution**: Kill the process on port 3000 or change PORT in `.env`
- Or: `lsof -i :3000` to find process ID, then `kill -9 <PID>`

### Getting 401 Unauthorized
- **Solution**: Make sure you logged in first and Postman has the session cookie
- Check: Click **Cookies** button in Postman to verify session is saved

### Getting 403 Forbidden
- **Problem**: You're trying to access another user's data
- **Solution**: This is expected! Each user can only access their own data
- Create your own categories/products to test

## API Response Examples

### Success Response
```json
{
  "status": "success",
  "data": { /* response data */ },
  "code": 200
}
```

### Error Response
```json
{
  "status": "error",
  "message": "Descriptive error message",
  "code": 400
}
```

## Author
Davide Silverii - App Development 1 Final Project

## Inventory Frontend

The React frontend is in `frontend/`. It includes registration and login, protected inventory routes, product and category forms, dashboard search, category filtering, loading states, empty states, and API error feedback.

Development:

```bash
npm run frontend
npm run dev
```

Run the frontend at `http://localhost:5173` and the API at `http://localhost:3000`. The Vite development server proxies `/api` requests to the Express server.

Production build:

```bash
npm run build
npm start
```

The Express server serves `frontend/dist` at `/` when the built frontend exists. The health endpoint is `/health`. Set `FRONTEND_ORIGINS` to the deployed frontend origin for separate-origin deployments.

In production (`NODE_ENV=production`), sessions are stored in the MySQL `sessions` table, which the server creates automatically. The configured database user must be allowed to create that table. Local development continues to use the default in-memory session store.

## Deploy to Railway

The app and its MySQL database can run in one Railway project. The app serves the React frontend and `/api` from the same domain.

1. Push the project to GitHub. Do not commit `.env`, `.env.save`, or local cookie files. The cookie export filenames are ignored by `.gitignore`.
2. In Railway, create a project from the GitHub repository and add a **MySQL** database service.
3. Configure the app service:
   - Build command: `npm ci --omit=dev && npm ci --prefix frontend --include=dev && npm run build`
   - Start command: `npm start`
   - Health check path: `/health`
   - Generate a public domain for the app service.
4. Add these app-service variables. Replace `MySQL` with the exact database service name, and use Railway's variable-reference picker if available:

   ```text
   NODE_ENV=production
   SESSION_SECRET=<long-random-secret>
   SESSION_COOKIE_SAME_SITE=lax
   FRONTEND_ORIGINS=https://<your-app-domain>
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   ```

   Generate `SESSION_SECRET` locally with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` and paste it into Railway's variable settings. Do not commit it. Railway supplies `PORT`.
5. Load `schema.sql` into the Railway database. To connect from MySQL Workbench or the `mysql` CLI, temporarily enable the database's public TCP proxy, use the displayed host/port/credentials, then disable public access. The database user must be allowed to create the `sessions` table; the production server creates it at startup.
6. Open the generated app URL. Verify registration, login after refresh, category and product CRUD, search/filtering, logout, protected API responses, and the `409` response when deleting a category that contains products.

For an existing database, apply `migrations/001_category_delete_restrict.sql` only after checking that its foreign-key constraint name matches your database.

Railway's Free plan has monthly usage credits and sleeps when idle; usage beyond included credits may cost extra. Check [current Railway pricing](https://railway.com/pricing) and monitor usage.
