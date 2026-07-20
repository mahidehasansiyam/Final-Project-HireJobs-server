# HireJobs Server

The REST API backend for the **HireJobs** job marketplace platform. A single-file Express application that provides endpoints for jobs, companies, applications, plans, and subscriptions.

## Tech Stack

| Technology | Purpose |
|---|---|
| Express 5 | HTTP framework (beta, not v4) |
| MongoDB (driver v7) | Database (raw driver, no Mongoose) |
| CORS | Cross-origin request handling |
| dotenv | Environment variable loading |

## API Endpoints

### Jobs

| Method | Path | Description |
|---|---|---|
| GET | `/api/jobs` | List all jobs. Optional query params: `companyId`, `status` |
| GET | `/api/jobs/:id` | Get a single job by ID |
| POST | `/api/jobs` | Create a new job |

### Companies

| Method | Path | Description |
|---|---|---|
| GET | `/api/companies` | List all companies with job counts |
| GET | `/api/my/companies` | Get companies by `recruiterId` query param |
| POST | `/api/companies` | Create a new company |
| PATCH | `/api/companies/:id` | Update a company's status (approve/reject) |

### Applications

| Method | Path | Description |
|---|---|---|
| GET | `/api/applications` | List applications. Optional query params: `applicantId`, `jobId` |
| POST | `/api/applications` | Create a new application |

### Plans & Subscriptions

| Method | Path | Description |
|---|---|---|
| GET | `/api/plans` | Get a plan by `plan_id` query param |
| POST | `/api/subscriptions` | Create a subscription and update the user's plan |

### Other

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check — returns plain text |
| * | `*` | 404 catch-all — returns `{ message: "Route <url> not found" }` |

## Getting Started

### Prerequisites

- Node.js 18+
- A running MongoDB instance (local or Atlas)

### Install Dependencies

```bash
cd hirejobs-server
npm install
```

### Environment Variables

Create a `.env` file in `hirejobs-server/`:

| Variable | Description |
|---|---|
| `MONGOBD_URI` | MongoDB connection string (note: typo is intentional — matches code) |
| `PORT` | Server port (optional, defaults to `7000`) |

### Run the Server

```bash
node index.js
```

The server starts at `http://localhost:7000`.

## Database

The server connects to a MongoDB database named **`hirejobs`** and uses six collections:

| Collection | Purpose |
|---|---|
| `jobs` | Job postings created by recruiters |
| `companies` | Company profiles (pending → approved/rejected workflow) |
| `applications` | Job applications submitted by seekers |
| `plans` | Subscription plan details and limits |
| `subscriptions` | Records of user subscription purchases |
| `user` | User accounts (managed by better-auth on the client side) |

## How It Works

### Architecture

Everything lives in a single file (`index.js`). The Express app connects to MongoDB on startup, initializes all route handlers inside the `run()` async function, and starts listening. The MongoDB client connection is kept open for the lifetime of the process.

### Middleware

- **CORS** — Allows all origins (`*`), all HTTP methods, and `Content-Type` / `Authorization` headers
- **JSON parser** — `express.json()` for parsing request bodies
- **404 handler** — Catches all unmatched routes

### Key Behaviors

- **No auth** — The server has zero authentication middleware. All endpoints are public. Auth is handled entirely by the client via `better-auth`.
- **No input validation** — Request bodies are spread directly into MongoDB documents.
- **Manual joins** — `GET /api/companies` iterates over all companies and runs a separate `countDocuments` query per company to attach job counts.
- **Compound operations** — `POST /api/subscriptions` both inserts a subscription record and updates the user's plan field in a single request.
