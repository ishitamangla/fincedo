# Fincedo Bank

A web app where bank customers apply for a **Personal Loan**, **Credit Card** or **Savings Account**, upload KYC documents, and track their application. Bank agents review applications and handle customer support tickets with the help of an **AI assistant** (summary, sentiment, suggested reply, next best actions).

> **Status:** runs locally (PostgreSQL + AWS S3 for documents).

<!-- SCREENSHOT 1: Landing / Login page -->
<img width="1160" height="780" alt="image" src="https://github.com/user-attachments/assets/b9a6c5d0-7da5-4c4f-a27b-fd743b6ff458" />


---

## Features

**Customer**
- Sign up, log in
- Apply for a Personal Loan, Credit Card or Savings Account (multi-section form with validation)
- Upload KYC documents (PAN card, ID/address proof, income proof as needed)
- Track application status and its history
- Raise support tickets (optionally linked to an application) and chat with support
- In-app notifications

**Agent**
- Queue of all applications, review and **Approve / Reject** with a remark (a reason is required to reject)
- View uploaded documents
- Support ticket inbox, reply to customers, resolve tickets
- **AI assistant** on each ticket: summary, sentiment, suggested reply, next best actions

<!-- SCREENSHOT 2: Customer dashboard -->
<img width="1306" height="565" alt="image" src="https://github.com/user-attachments/assets/bba6de98-3063-4b18-8213-32c7090c2786" />

<!-- SCREENSHOT 3: Application form with document upload -->
<img width="732" height="822" alt="image" src="https://github.com/user-attachments/assets/0887cf09-66e7-4125-a723-e897605b85c1" />

<!-- SCREENSHOT 4: Agent queue and application review -->
<img width="851" height="280" alt="image" src="https://github.com/user-attachments/assets/b3a87db1-55da-4336-a1ef-d356a7f51321" />
<img width="882" height="776" alt="image" src="https://github.com/user-attachments/assets/b96cb88c-76cc-4f82-9234-7773998e84d3" />



<!-- SCREENSHOT 5: Agent ticket page showing the AI panel -->
<img width="822" height="867" alt="image" src="https://github.com/user-attachments/assets/1c881b37-97fb-4ebe-8611-41f810c607fa" />


---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Vite 5 |
| Backend | ASP.NET Core 8 (Web API), Entity Framework Core 8 |
| Database | PostgreSQL (SQLite is the zero-setup default) |
| File storage | AWS S3 (local `uploads/` folder is the default) |
| Auth | JWT bearer tokens, BCrypt password hashing, role based (`customer`, `agent`) |
| AI | Groq (OpenAI-compatible API); Anthropic is also supported; rule-based fallback |
| API docs | Swagger UI (Development only) |

---

## Project structure

```
fincedo/
├── backend/      ASP.NET Core API (Controllers, Services, Models, Data)
└── frontend/     React app (pages, components, context, utils)
```

---

## Prerequisites

- .NET 8 SDK
- Node.js 18+ and npm
- PostgreSQL (optional, SQLite is used if you skip it)
- An AWS account with an S3 bucket (optional, files are saved locally if you skip it)
- A Groq API key (optional, a rule-based assistant is used if you skip it)

---

## Configuration

All settings live in `backend/appsettings.json`. **Secrets are left empty on purpose.** Set them with .NET user-secrets (they stay on your machine and never reach git) or with environment variables (use `__` instead of `:`, e.g. `Jwt__Secret`).

| Setting | Required | Description |
|---|---|---|
| `Jwt:Secret` | **Yes** | Random string, at least 32 characters. The app will not start without it. |
| `Database:Provider` | No | `Sqlite` (default) or `Postgres` |
| `ConnectionStrings:Default` | No | Database connection string. For Postgres: `Host=localhost;Port=5432;Database=fincedo;Username=postgres;Password=<password>` |
| `Seed:AgentName` / `Seed:AgentEmail` / `Seed:AgentPassword` | Yes, for the first run | Creates the first agent account (see below) |
| `Storage:Bucket` | No | S3 bucket name. Empty means files are stored in `backend/uploads/`. |
| `Storage:Region` | No | AWS region, default `ap-south-1` |
| `Ai:Provider` | No | `groq` (default) or `anthropic` |
| `Ai:ApiKey` | No | API key for the provider. Empty means the rule-based assistant is used. |
| `Ai:Model` | No | Model name, for example `openai/gpt-oss-120b` |
| `Cors:Origins` | No | Allowed frontend origins, default `http://localhost:5173` |

Frontend: set `VITE_API_URL` only if the API is not at `http://localhost:5080/api`.

### Agent account

The first agent account is created automatically when the database is created for the first time, using the `Seed:*` settings above. It is created only if no agent exists yet. To change the agent password later, delete the agent row from the database and restart the backend with new `Seed:*` values.

Customers register themselves from the **Sign up** page.

Agent credentials are shared in the submission message, not in this repository.

## Run locally

### 1. Backend

```powershell
cd backend

dotnet user-secrets set "Jwt:Secret" "<random string, 32+ characters>"
dotnet user-secrets set "Seed:AgentName" "<agent name>"
dotnet user-secrets set "Seed:AgentEmail" "<agent email>"
dotnet user-secrets set "Seed:AgentPassword" "<strong password>"

# optional: PostgreSQL
dotnet user-secrets set "Database:Provider" "Postgres"
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5432;Database=fincedo;Username=postgres;Password=<password>"

# optional: Groq AI assistant
dotnet user-secrets set "Ai:ApiKey" "<groq api key>"
dotnet user-secrets set "Ai:Model" "openai/gpt-oss-120b"

# optional: S3 storage (see S3 section below)
dotnet user-secrets set "Storage:Bucket" "<bucket name>"

$env:ASPNETCORE_ENVIRONMENT = "Development"
dotnet run
```

User-secrets are loaded only in the `Development` environment, so setting `ASPNETCORE_ENVIRONMENT` is required. On macOS/Linux use `export ASPNETCORE_ENVIRONMENT=Development`.

The API starts at **http://localhost:5080**. Swagger UI is at `http://localhost:5080/swagger` (Development only). Tables are created automatically on first start.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

---

## PostgreSQL (optional)

Create an empty database named `fincedo` (for example with pgAdmin or `createdb fincedo`) and point `ConnectionStrings:Default` to it. The app creates the tables itself. pgAdmin is only used to browse the data; the app does not depend on it.

## AWS S3 for KYC documents (optional)

1. Create a **private** S3 bucket (keep "Block all public access" on).
2. Create an IAM user with this policy and run `aws configure` with its access keys:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject"],
    "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/kyc/*"
  }]
}
```

3. Set `Storage:Bucket` (and `Storage:Region` if not `ap-south-1`).

The backend contains no AWS keys. It uses the standard AWS credential chain (`aws configure`, environment variables, or an IAM role). Documents are stored under the `kyc/` prefix with server-side encryption (AES-256) and are only served to the owner or an agent through the API.

---

## API overview

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a customer account |
| POST | `/api/auth/login` | Public | Log in, returns a JWT |
| GET | `/api/auth/me` | Logged in | Current user |
| PUT | `/api/auth/profile` | Logged in | Update profile |
| POST | `/api/applications` | Customer | Submit an application with documents |
| GET | `/api/applications` | Customer | My applications |
| GET | `/api/applications/all` | Agent | All applications |
| GET | `/api/applications/{id}` | Owner / Agent | One application |
| POST | `/api/applications/{id}/decision` | Agent | Move to Under Review / Approved / Rejected |
| GET | `/api/applications/{id}/documents/{docId}` | Owner / Agent | Download a document |
| POST | `/api/tickets` | Customer | Create a support ticket |
| GET | `/api/tickets` | Logged in | List tickets (own, or all for agents) |
| GET | `/api/tickets/{id}` | Owner / Agent | One ticket with its messages |
| POST | `/api/tickets/{id}/messages` | Owner / Agent | Reply on a ticket |
| POST | `/api/tickets/{id}/analyze` | Agent | Run the AI assistant on a ticket |
| POST | `/api/tickets/{id}/resolve` | Agent | Resolve a ticket |
| GET | `/api/notifications` | Logged in | My notifications |
| POST | `/api/notifications/read-all` | Logged in | Mark all as read |

Application status flow: `Submitted` → `Under Review` → `Approved` or `Rejected`. Every change is recorded in the application history.

---

## Security notes

- Passwords are hashed with BCrypt; sessions use signed JWTs with an expiry.
- Role based authorization on every endpoint (customers see only their own data).
- Uploads are limited to PDF, JPG and PNG up to 5 MB.
- Customer ticket text is treated as data by the AI assistant, which is told to ignore instructions inside it (prompt-injection guard).
- No secrets are stored in the repository.

---

## Limitations and future work

- **No RAG yet.** The AI assistant does not use any company-specific knowledge base. It only sees the ticket conversation, the linked application's status and a short system prompt, so suggested replies are not grounded in Fincedo's own policies or rules. A planned improvement is a **Retrieval-Augmented Generation (RAG)** layer over a knowledge base of company policies, FAQs and product rules, so replies and next-best-actions follow official guidelines.
- **Not deployed.** The app has only been run locally. Deployment (for example EC2 with RDS, or containers) is future work.
- No email/SMS delivery; notifications are in-app only.
- The AI output is a suggestion for the agent. An agent must review it before replying.
