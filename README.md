# API Sentinel

**API Sentinel** is an API monitoring and incident-management application. It registers API endpoints, checks their availability and response time, records monitoring results, manages incidents and notifications, and uses Groq AI to generate evidence-based incident analysis.

> **Project status:** The current version is configured for local development with MySQL. Cloud hosting and public deployment are intentionally postponed.

## Features

- **Authentication:** User registration, login, JWT-based authentication, and protected routes.
- **Endpoint management:** Register, view, update, and deactivate monitored API endpoints.
- **Automated monitoring:** Scheduled HTTP checks that record response status and response time.
- **Monitoring history:** Persisted check results for reviewing endpoint behaviour over time.
- **Incident management:** Create and update incidents based on monitoring results, acknowledge incidents, and resolve them manually or after recovery.
- **Notifications:** Store incident-opened and incident-resolved notifications, with read/unread state.
- **AI diagnostics:** Send incident evidence to Groq and receive a structured root-cause assessment, analysis, recommendations, confidence, evidence, and limitations.
- **AI analysis history:** Save generated analyses in MySQL and retrieve previously saved results without making another Groq request.
- **URL safety checks:** Validate monitoring targets and pin DNS results before making monitoring requests.

## Technology stack

| Area                 | Technologies                                                  |
| -------------------- | ------------------------------------------------------------- |
| Frontend             | React, Vite, Tailwind CSS, React Router, Axios, Lucide React  |
| Backend              | Node.js, Express.js, Axios                                    |
| Database             | MySQL 8.x, `mysql2`                                           |
| Authentication       | JSON Web Tokens (JWT), password hashing                       |
| AI                   | Groq API, configurable model (currently `openai/gpt-oss-20b`) |
| Scheduled monitoring | `node-cron`                                                   |

## Application architecture

```text
Browser
  |
  v
React + Vite frontend (localhost:5173)
  |
  | HTTP requests (authenticated where required)
  v
Express backend (localhost:5000)
  |                \
  |                 \---- Groq API (incident analysis)
  v
Local MySQL database (127.0.0.1:3306)
```

The monitoring scheduler runs inside the backend process. During local development, scheduled checks therefore run only while the backend process and the laptop are running.

## Repository structure

```text
api-sentinel/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── aiController.js
│   │   │   ├── apiController.js
│   │   │   ├── authController.js
│   │   │   ├── incidentController.js
│   │   │   ├── monitoringController.js
│   │   │   └── notificationController.js
│   │   ├── jobs/
│   │   │   └── monitoringJob.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js
│   │   ├── routes/
│   │   │   ├── aiRoutes.js
│   │   │   ├── apiRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── incidentRoutes.js
│   │   │   ├── monitoringRoutes.js
│   │   │   └── notificationRoutes.js
│   │   ├── services/
│   │   │   └── monitoringService.js
│   │   ├── utils/
│   │   │   ├── auth.js
│   │   │   └── urlSafety.js
│   │   └── server.js
│   └── .env                 # Create locally; never commit
│
└── frontend/
    ├── src/
    │   ├── api/
    │   ├── assets/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── App.jsx
    │   ├── App.css
    │   ├── index.css
    │   └── main.jsx
    └── package.json
```

## Requirements

- Windows, macOS, or Linux
- Node.js and npm
- MySQL 8.x
- A Groq API key for AI diagnostics

The project was developed and checked locally with Node.js 24.x, npm 11.x, and MySQL 8.0.46. Other compatible versions may work but have not been verified here.

## Local setup

### 1. Clone the repository

```bash
git clone <your-github-repository-url>
cd api-sentinel
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Create the MySQL database

Create a database named `api_sentinel` in MySQL and apply the project's database schema for these tables:

- `users`
- `monitored_apis`
- `check_results`
- `incidents`
- `notifications`
- `ai_analyses`

A database backup made on the developer's computer is not part of this repository. Do not commit a personal database dump containing user records or other private data. For a reproducible public setup, include a reviewed, data-free schema SQL file in the repository and document its import command.

For local development, the backend is configured to connect to MySQL at `127.0.0.1:3306`. Use a dedicated MySQL application account with access only to the `api_sentinel` database; do not use the MySQL root account in the application configuration.

### 4. Configure backend environment variables

Create `backend/.env` using the following template and replace the placeholders with your own values:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=api_sentinel_app
DB_PASSWORD=replace_with_your_local_mysql_password
DB_NAME=api_sentinel

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=your_configured_expiration

GROQ_API_KEY=replace_with_your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

Use the exact `JWT_EXPIRES_IN` format expected by the backend's authentication utility. Keep all actual credentials in your local `.env` file. Never paste secrets into source code, screenshots, issue reports, or this README.

### 5. Start the backend

For development with automatic restarts:

```bash
npm run dev
```

To run the configured start command:

```bash
npm start
```

The backend listens on port `5000` by default. Its root health endpoint is:

```text
http://localhost:5000/
```

### 6. Install and start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (typically `http://localhost:5173`). The frontend API client must point to the local backend at `http://localhost:5000` for this local setup.

## AI diagnostics

AI diagnostics use the Groq Chat Completions API. The model is configured using `GROQ_MODEL`; the current local configuration uses `openai/gpt-oss-20b`.

The backend exposes these AI routes (authentication required):

| Method | Route                            | Purpose                                             |
| ------ | -------------------------------- | --------------------------------------------------- |
| `POST` | `/api/ai/incidents/:id/analyze`  | Generate and save a new AI analysis for an incident |
| `GET`  | `/api/ai/incidents/:id/analyses` | Retrieve saved analyses for an incident             |

The analysis is based on the incident and monitoring evidence available in the database. AI output is an assistant-generated diagnosis, not proof of the underlying cause; validate recommendations against application logs and the actual endpoint implementation.

## Main API route groups

The Express application registers these route groups:

| Base path            | Purpose                                   |
| -------------------- | ----------------------------------------- |
| `/api/auth`          | Registration and login                    |
| `/api/endpoints`     | Monitored API endpoint management         |
| `/api/monitoring`    | Monitoring operations and results         |
| `/api/incidents`     | Incident retrieval and status management  |
| `/api/notifications` | Notification retrieval and read state     |
| `/api/ai`            | AI incident analysis and analysis history |

For exact methods, request bodies, and response examples, refer to the corresponding files in `backend/src/routes/` and `backend/src/controllers/`.

## Database tables

| Table            | Purpose                                      |
| ---------------- | -------------------------------------------- |
| `users`          | Application user accounts                    |
| `monitored_apis` | API endpoint configuration                   |
| `check_results`  | Historical monitoring checks                 |
| `incidents`      | Detected API incidents and their status      |
| `notifications`  | Incident notifications and read/unread state |
| `ai_analyses`    | Groq analysis inputs and saved results       |

## Validation performed

The following checks were completed during local development:

- Frontend production build completed successfully with Vite.
- All backend JavaScript source files passed `node --check` syntax validation.
- Backend started using `npm start` and returned a successful root health response.
- Local MySQL connection and monitoring scheduler startup were verified.
- Monitoring results and incident records were inspected in MySQL.
- Manual incident resolution notification creation and duplicate prevention were verified.
- Groq analysis was generated for incidents and saved in `ai_analyses`.
- Saved AI analysis history was retrieved through the authenticated API.

**Automated backend tests are not configured yet.** The current backend `test` script is the default placeholder and does not run a test suite.

## Security notes

- Keep `backend/.env` out of version control. Add `.env` files to `.gitignore` and commit only safe example templates.
- Use a dedicated database user with only the permissions the application needs.
- The local MySQL server is configured to bind to `127.0.0.1`; do not expose port `3306` to the public internet.
- The local MySQL RSA public-key authentication configuration is for the local development connection. Use verified TLS when connecting to a remote database.
- The backend validates monitoring targets and pins validated DNS results. Do not bypass these checks or enable redirects to invalidated destinations.
- Never expose the Groq API key to the frontend.
- Review logs and error responses to ensure credentials and tokens are not recorded.

## Backup

Keep database backups outside the Git repository and protect them because they may contain user and incident data. A local SQL dump was created during development and its table definitions and data statements were inspected. Store a second protected copy on a separate drive or secure backup location. Periodically test restoration into a separate, disposable database before relying on a backup for recovery.

## Deployment status

Cloud deployment is currently postponed. The current configuration is for local development and depends on the developer's running backend and local MySQL service. A public resume link will require a separately configured frontend host, backend host, managed database, production secrets, HTTPS, CORS configuration, and a deployment-specific monitoring/scheduler plan.

## License

Add a license before distributing or accepting contributions. Until a license is added, all rights remain with the copyright holder.
