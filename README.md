# ToggleNest

ToggleNest is a full-stack MERN project-management and team-collaboration application. It helps teams organize workspaces and projects, manage development sprints, assign tasks, use a Kanban-style board, invite members, and review project progress through dashboard analytics.

The problem it addresses is fragmented project coordination: team members need one place to manage workspaces, projects, sprints, task status, assignments, invitations, and progress. ToggleNest provides a responsive React interface backed by REST APIs, authenticated application routes, and MongoDB persistence.

## Live Deployment

- **Frontend:** [https://my-app-peach-kappa.vercel.app](https://my-app-peach-kappa.vercel.app)
- **Backend:** [https://two-togglenest-frigga-assignment.onrender.com](https://two-togglenest-frigga-assignment.onrender.com)
- **GitHub Repository:** [https://github.com/devesh-2005pc/2.-ToggleNest-Frigga-Assignment](https://github.com/devesh-2005pc/2.-ToggleNest-Frigga-Assignment)

The backend subsequently deployed successfully, with Render logs confirming that the server started and MongoDB connected.

## Demo

Watch the [recorded application demo](screenshots/Frigga_Assignment_Demo.mp4). The video demonstrates the ToggleNest application workflow.

## Features and Functionality

- Secure user registration and login
- JWT-based authentication and protected application routes
- Password hashing with Bcrypt
- Workspace creation, switching, deletion, and membership management
- Project creation, listing, and deletion
- Task creation, assignment, status updates, deletion, counting, and archiving completed tasks
- Sprint creation, listing, and deletion
- Kanban board workflow
- Team member and invitation management
- Public invitation acceptance flow
- Dashboard overview and analytics
- Responsive navigation and dashboard views
- Automatic frontend logout after a `401` API response

## Technology Stack

### Frontend

- React 19
- Vite
- JavaScript
- React Router
- Axios
- `@hello-pangea/dnd` for drag-and-drop functionality
- Recharts
- SweetAlert2
- Papa Parse
- React Icons
- CSS

### Backend

- Node.js
- Express 5
- JSON Web Tokens (`jsonwebtoken`)
- Bcrypt.js
- Nodemailer
- CORS
- dotenv

### Database

- MongoDB
- Mongoose

### Deployment

- Vercel for the frontend
- Render for the backend
- MongoDB Atlas or a local MongoDB instance for data storage

## Application Architecture

```text
Browser
  |
  | React routes and UI actions
  v
React/Vite Frontend
  |
  | Axios HTTP requests with Authorization: Bearer <JWT>
  v
Express REST API
  |
  | Authentication middleware and controllers
  v
Mongoose models
  |
  v
MongoDB
```

### Frontend

The React application uses `react-router-dom` for public routes such as login and signup, and protected routes for dashboards, workspaces, sprints, boards, analytics, and team pages. A shared Axios instance adds the locally stored JWT to API requests and removes the local session after a `401` response.

The frontend fallback uses `http://localhost:5000/api` unless `VITE_BACKEND_URL` is configured.

### Backend

The Express server:

- Parses JSON request bodies.
- Applies CORS configuration.
- Mounts REST route groups under `/api/auth`, `/api/projects`, `/api/tasks`, `/api/workspaces`, `/api/users`, `/api/team`, `/api/sprints`, and `/api/dashboard`.
- Uses controllers for business logic and Mongoose models for MongoDB operations.
- Protects application operations with JWT middleware.
- Starts on `process.env.PORT` or port `5000`.

Examples of implemented API groups:

| API group | Main operations |
|---|---|
| `/api/auth` | Register, login, retrieve the current user/profile |
| `/api/projects` | Create, list, and delete projects |
| `/api/tasks` | Create, list, update, delete, count, and archive tasks |
| `/api/workspaces` | Create, list, switch, delete, and manage workspace members |
| `/api/team` | List members/invitations and create, accept, or cancel invitations |
| `/api/sprints` | Create, list, and delete sprints |
| `/api/dashboard` | Retrieve dashboard overview data |

### Authentication Flow

1. The user registers or logs in through `/api/auth`.
2. The backend verifies credentials and issues a signed JWT.
3. The frontend stores the token and user information locally.
4. Axios sends `Authorization: Bearer <token>` on subsequent requests.
5. JWT middleware verifies the token before protected controllers execute.
6. A `401` response removes the local session and redirects the browser to login.

### MongoDB and Mongoose

Mongoose connects to MongoDB using `MONGO_URI`. The backend contains models for users, projects, tasks, workspaces, sprints, invitations, and backlog items. Controllers use these models to create and query application documents. MongoDB Atlas can be used for hosted deployments; a local MongoDB installation can be used for development.

## Prerequisites

- Node.js and npm
- MongoDB Atlas or local MongoDB
- A terminal
- Git
- A modern browser

Use a Node.js version compatible with Vite and the packages in `frontend/my-app/package.json`, plus a Node.js version compatible with Express and the packages in `backend/package.json`.

## MongoDB Setup

### MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user with the required read/write access.
3. Allow access from the application's development or deployment network.
4. Copy the Atlas connection string.
5. Set it as `MONGO_URI` in the backend environment.

### Local MongoDB

1. Install and start MongoDB locally.
2. Use a local URI such as `mongodb://127.0.0.1:27017/togglenest`.
3. Set the URI as `MONGO_URI` in `backend/.env`.
4. Confirm the backend log shows that MongoDB has connected.

## Installation

```bash
git clone https://github.com/devesh-2005pc/2.-ToggleNest-Frigga-Assignment.git
cd 2.-ToggleNest-Frigga-Assignment
```

The repository contains the Express backend in `backend/` and the Vite frontend in `frontend/my-app/`.

## Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from the variable names below, then start the server:

```bash
npm start
```

For automatic backend restarts during development:

```bash
npm run dev
```

The backend uses `http://localhost:5000` by default.

## Frontend Setup

Open a second terminal:

```bash
cd frontend/my-app
npm install
npm run dev
```

The Vite development server normally runs at `http://localhost:5173`.

For a production build:

```bash
npm run build
```

To preview the built frontend:

```bash
npm run preview
```

## Environment Variables

Never commit real credentials or secrets. Use local `.env` files and deployment-provider secret settings.

### Backend: `backend/.env`

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/togglenest
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:5173
EMAIL_USER=example@example.com
EMAIL_PASS=replace-with-an-email-app-password
```

- `PORT`: Optional backend port; defaults to `5000`.
- `MONGO_URI`: MongoDB Atlas or local MongoDB connection string.
- `JWT_SECRET`: Secret used to sign and verify JWTs.
- `FRONTEND_URL`: Allowed frontend origin, or a comma-separated list of origins.
- `EMAIL_USER`: Sender account used by Nodemailer.
- `EMAIL_PASS`: Email provider password or app password.

### Frontend: `frontend/my-app/.env.local`

```env
VITE_BACKEND_URL=http://localhost:5000/api
```

- `VITE_BACKEND_URL`: Base URL for the backend API. The frontend falls back to `http://localhost:5000/api` when it is not set.

For the assignment deployment, set `VITE_BACKEND_URL` to:

```env
VITE_BACKEND_URL=https://two-togglenest-frigga-assignment.onrender.com/api
```

Configure the deployed backend with the assignment frontend origin as `FRONTEND_URL`:

```env
FRONTEND_URL=https://my-app-peach-kappa.vercel.app
```

## Usage

1. Open the frontend.
2. Register a new account or log in.
3. Create or switch workspaces.
4. Create projects and development sprints.
5. Add, assign, and update tasks.
6. Use the board to move work through its status.
7. Invite team members or accept invitations.
8. Review project and productivity information in the dashboard.

## Testing and Verification

### Automated Tests

No automated test suite or test configuration was found in this repository. The backend package scripts provide `start` and `dev`; the frontend package scripts provide `dev`, `build`, `lint`, and `preview`, but no test script or test files were found.

Therefore, test pass or failure rates and coverage should not be reported until automated tests are added.

### Manual Checks Recorded During Documentation

The following checks were performed while preparing this README:

- Verified that the assignment frontend URL serves a React/Vite application.
- Verified that the assignment backend root and `/api/test` endpoint currently return HTTP `503` during direct validation; this may indicate a Render service outage or cold-start state.
- Reviewed the backend route groups and frontend route definitions.
- Reviewed the source files for environment-variable names and verified that no real secret values are included here.

These checks confirm deployment reachability and source configuration, but they are not a complete end-to-end functional test.

### Suggested Verification Checklist

- Run `npm run build` from `frontend/my-app/`.
- Run `npm run lint` from `frontend/my-app/`.
- Register and log in with a test account.
- Verify JWT-protected routes reject missing or invalid tokens.
- Create, switch, delete, and manage a workspace.
- Create, assign, update, archive, and delete tasks.
- Create and delete sprints.
- Send, cancel, accept, and remove team invitations.
- Verify dashboard values after creating and updating records.
- Verify MongoDB records are created and updated by Mongoose.
- Verify frontend and backend behavior across desktop and mobile widths.

## Known Limitations

- No automated test suite or test documentation is currently present in the repository.
- No screenshots or demonstration walkthrough are stored in the repository.
- Render can cold-start or suspend a backend service, making the backend temporarily unavailable.
- Email invitation delivery depends on correctly configured `EMAIL_USER` and `EMAIL_PASS`.
- Environment-dependent deployment behavior requires `VITE_BACKEND_URL` and `FRONTEND_URL` to be configured consistently.
- The repository's README and package scripts do not establish a required Node.js or MongoDB version range.
- Real-time notification and chat functionality may be listed as future work rather than implemented behavior.

## Security Assessment

The repository underwent a read-only security review of the MERN backend. The full findings are documented in [SECURITY-REVIEW.md](./SECURITY-REVIEW.md).

The assessment identified eight findings across high-, medium-, and low-severity areas, including access control, invitation handling, authentication, project and sprint deletion, password validation, and API input handling. Some findings are confirmed, one is partially fixed, and project deletion's owner-scoped behavior and several invitation protections are documented as already fixed in the current source.

These entries are assessment findings, not proof that unresolved vulnerabilities have been remediated or that fixes are deployed.

## Future Improvements

- Add unit and integration tests for authentication, controllers, routes, and React components.
- Add API documentation and a health/readiness endpoint.
- Add CI/CD for linting, builds, tests, and deployment checks.
- Pin tested Node.js and MongoDB versions.
- Add screenshots or a short product walkthrough.
- Add real-time notifications and team chat.
- Add calendar integration and file attachments.
- Add richer analytics and reporting.
- Improve role and permission enforcement.
- Add dark and light themes.

## AI Development Experience

This README was prepared with AI-assisted documentation support. VS Code Copilot was used to inspect the project structure and source files and to identify existing README, route, environment-variable, testing, and deployment details.

CodeZero also assisted with read-only review work:

- Performed a security review of the MERN repository.
- Re-verified and classified the eight security findings as confirmed, partially fixed, or already fixed.
- Created `SECURITY-REVIEW.md` with affected files, impact, and remediation guidance.
- Used source inspection and Git checks for independent verification.

CodeZero did not modify application code, fix vulnerabilities, or run application tests during this documentation work. The repository does not include records proving which original application features were entirely AI-generated.

## AI-Assisted Development Activities

### 1. README requirements audit

- **Task:** Compare the existing README against the Frigga Cloud Labs MERN assessment requirements.
- **Tool:** VS Code Copilot.
- **Independent verification:** Reviewed the root README and the backend/frontend README files separately.
- **Outcome:** Identified missing architecture, setup, testing, AI, limitation, and screenshot details.

### 2. Architecture verification

- **Task:** Document the actual frontend-to-backend flow and REST API structure.
- **Tool:** VS Code Copilot.
- **Independent verification:** Reviewed `frontend/my-app/src/App.jsx`, `frontend/my-app/src/api/axios.js`, `backend/index.js`, route modules, and Mongoose model files.
- **Outcome:** Produced a README architecture section grounded in implemented routes and JWT/Axios/Mongoose behavior.

### 3. Environment-variable documentation

- **Task:** Identify backend and frontend environment-variable names and provide safe examples.
- **Tool:** VS Code Copilot.
- **Independent verification:** Searched source code for `process.env.*` and `import.meta.env.*` references.
- **Outcome:** Documented `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, `VITE_BACKEND_URL`, and `PORT` without exposing real secrets.

### 4. Deployment and testing review

- **Task:** Verify the assignment deployment links and determine what testing documentation already exists.
- **Tool:** VS Code Copilot.
- **Independent verification:** Opened the supplied frontend and backend URLs and searched the repository for test files/configuration and test scripts.
- **Outcome:** Confirmed the frontend was reachable, observed backend HTTP `503` during validation, and documented that no automated test suite was found instead of inventing test results.
