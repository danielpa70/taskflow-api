# Project 1 Plan — TaskFlow API (spec-work)

**Date**: 2026-08-17 (v3 — with Passport.js for auth)
**Status**: Plan ready · Not implemented
**Objective**: Complete REST API in Node.js/Express/TypeScript that will serve as (a) demonstrable portfolio, (b) base for Project 2 (frontend), and (c) quality proof for Gig 1.

---

## 1. Scope

A task management API with **users, projects, and tasks**, featuring JWT authentication, project-scoped roles, validation, tests, Swagger documentation, and deployment. Rich enough to demonstrate all 6 gig promises, without over-engineering.

**What this demo sells** (mapped against gig copy):
- REST API with Node/Express/TypeScript ✅
- Database design (PostgreSQL) ✅
- JWT Auth + RBAC roles ✅
- Validation, error handling, security ✅
- Swagger/OpenAPI ✅
- Tests + typed code ✅

---

## 2. Stack and technical decisions

| Decision | Choice | Why |
|---|---|---|
| Runtime | Node.js 20 LTS+ | Stable, standard |
| Framework | Express | What the gig sells |
| Language | TypeScript strict | Profile promise |
| ORM | **Prisma** | Auto-typed migrations; most common in backend gigs |
| DB | PostgreSQL | Gig promise; Render/Railway offer it free |
| Validation + contracts | **Zod** | Schemas as single source of truth: validation + types + Swagger in one |
| Auth | **Passport.js** + JWT (access 15 min + refresh 7 days) | Industry standard in Express; strategy pattern = cleaner, testable code |
| Auth strategies | `passport-local` (login) + `passport-jwt` (route verification) | Two separate strategies: one for credential matching, one for token verification |
| Passwords | bcrypt (via Passport local) | Standard, Passport handles it internally |
| Tests | Jest + Supertest | TDD: tests before implementation |
| Docs | **Spec-first** via Zod + `@asteasolutions/zod-to-openapi` | Swagger generated from schemas, not hand-written |
| Security | helmet + cors + express-rate-limit | Expected basic checklist |
| Logs | pino | Production-grade, it shows |
| Lint/format | ESLint + Prettier | Clean code on GitHub |

### 2.1 Architecture decisions

**Structure: thin layers per module, no Clean Architecture.**

For a 10-15 endpoint API, Clean Architecture (use-cases, repository interfaces, separate domain entities) is overkill. You need something organized and clear, not enterprise.

```
Layer rule: routes → controllers → services → Prisma
Controllers: HTTP only (parse request, call service, respond)
Services: business logic + DB access via Prisma
Never: controllers touch DB, services respond to HTTP
```

**Why not Clean Architecture:**
- Adds unnecessary layers for this endpoint volume
- Fiverr buyers don't evaluate design patterns; they evaluate: does it work? is it documented? does it have tests?
- Looks clean in the repo without 15 abstract folders
- If a client asks for an enterprise refactor later, you know how — but you don't need it to sell

**Self-contained modules:** each module (auth, projects, tasks) groups its routes, controllers, services, and schemas. No shared/domain/infrastructure.

### 2.2 Zod as the central contract

Zod schemas are **the single source of truth of the project**. One schema feeds:

| Layer | How it's used |
|---|---|
| Input validation | `schema.parse(req.body)` in middleware or controller |
| TypeScript types | `z.infer<typeof schema>` — type is generated, never defined separately |
| Swagger/OpenAPI | `@asteasolutions/zod-to-openapi` converts schemas to OpenAPI automatically |
| Tests | Same schemas are used to generate valid/invalid test data |

```typescript
// Example: one schema defines contract + type + swagger
export const CreateTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().datetime().optional(),
});

export type CreateTaskDTO = z.infer<typeof CreateTaskSchema>;
// ↑ You never define the type separately. It never goes out of sync.
```

> **Note**: don't call everything "value objects" if they aren't strictly. Zod schemas act as input contracts. Real value objects (Money, Email, Priority) have behavior — here schemas validate and type, which is what's needed.

### 2.3 Methodology: Spec-first + TDD

**Spec-first**: you define what the API does (OpenAPI via Zod schemas) before implementing. Not a heavy process — it's:

1. Zod schemas are written first (input contracts)
2. Swagger is generated from those schemas (documentation from day 1)
3. Tests are written against defined schemas and endpoints
4. Implementation makes the tests go green

**TDD**: each endpoint follows the red → green → refactor cycle:

```
1. Write a failing test (red)
2. Implement minimum to make it pass (green)
3. Refactor with confidence (the test protects you)
4. Commit with both: test + implementation
```

**What's reflected in the repo:**
- Zod schemas as the starting point (before controllers/services)
- Working Swagger from the first feature
- Commits showing red tests → green tests
- README documenting the approach ("spec-first with TDD")
- `npm test` + `npm run test:cov` as standard scripts

---

## 3. User Stories with acceptance criteria

User stories define **what** to build in business language. Acceptance criteria (Given/When/Then) define **how** to verify it. This is the first thing shown to a buyer: "this is how we define before we build".

### Epic 1 — Authentication and user management

#### US-01: User registration
> *As a new user, I want to create an account with email and password so I can access the API.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful registration | I don't exist in the system | POST `/api/auth/register` with valid email and password ≥ 8 chars | Receive 201 + created user (no passwordHash) + access token + refresh token |
| AC-2 | Duplicate email | User with `test@mail.com` already exists | POST `/api/auth/register` with `test@mail.com` | Receive 409 with `USER_ALREADY_EXISTS` |
| AC-3 | Invalid email | — | POST `/api/auth/register` with `not-an-email` | Receive 400 with email field validation error |
| AC-4 | Weak password | — | POST `/api/auth/register` with 3-character password | Receive 400 with password field validation error |

#### US-02: Login
> *As a registered user, I want to log in with my email and password to get an access token.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful login | User exists with valid credentials | POST `/api/auth/login` with correct email + password | Receive 200 + access token (15 min) + refresh token (7 days) |
| AC-2 | Wrong credentials | User exists | POST `/api/auth/login` with wrong password | Receive 401 with `INVALID_CREDENTIALS` |
| AC-3 | Unregistered email | — | POST `/api/auth/login` with non-existent email | Receive 401 with `INVALID_CREDENTIALS` (same error, don't leak if email exists) |

#### US-03: Session renewal
> *As an authenticated user, I want to renew my access token without logging in again to keep my session active.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful refresh | I have a valid refresh token | POST `/api/auth/refresh` with refresh token | Receive new access token + new refresh token (rotation) |
| AC-2 | Expired refresh | My refresh token expired | POST `/api/auth/refresh` with expired refresh token | Receive 401 with `TOKEN_EXPIRED` |
| AC-3 | Revoked refresh | My refresh token was revoked (previous logout) | POST `/api/auth/refresh` with revoked refresh token | Receive 401 with `TOKEN_REVOKED` |

#### US-04: Logout
> *As an authenticated user, I want to end my session so my refresh token stops working.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful logout | I have a valid refresh token | POST `/api/auth/logout` with refresh token | Receive 200 + refresh token revoked in DB |
| AC-2 | Token already revoked | I already logged out | POST `/api/auth/logout` with same refresh token | Receive 200 (idempotent, no error) |

#### US-05: View and edit profile
> *As an authenticated user, I want to view and update my personal information.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | View profile | I am authenticated | GET `/api/auth/me` with valid access token | Receive 200 with my profile (id, email, name, createdAt) |
| AC-2 | Update name | I am authenticated | PATCH `/api/auth/me` with `{ name: "New name" }` | Receive 200 with updated name |
| AC-3 | No authentication | — | GET `/api/auth/me` without token | Receive 401 with `UNAUTHORIZED` |

---

### Epic 2 — Project management

#### US-06: Create project
> *As an authenticated user, I want to create a project to organize tasks with a team.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful creation | I am authenticated | POST `/api/projects` with `{ name: "My project" }` | Receive 201 + created project + I am OWNER in ProjectMember |
| AC-2 | Empty name | I am authenticated | POST `/api/projects` with `{ name: "" }` | Receive 400 with validation error |
| AC-3 | No authentication | — | POST `/api/projects` without token | Receive 401 |

#### US-07: List my projects
> *As an authenticated user, I want to see the projects I'm a member of to navigate between them.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Projects exist | I am a member of 3 projects | GET `/api/projects` | Receive 200 with list of 3 projects (including my role in each) |
| AC-2 | No projects | I'm not a member of any project | GET `/api/projects` | Receive 200 with empty list `{ data: [] }` |

#### US-08: View project details
> *As a project member, I want to see its information and member list.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | I am a member | I am a member of the project | GET `/api/projects/:id` | Receive 200 with project + members with their roles |
| AC-2 | I'm not a member | I don't belong to the project | GET `/api/projects/:id` | Receive 404 (don't reveal existence) |

#### US-09: Invite members to project
> *As an OWNER or ADMIN of a project, I want to invite other users by email to collaborate.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful invite | I am OWNER, user exists | POST `/api/projects/:id/members` with `{ email, role: "MEMBER" }` | Receive 201 + member added with specified role |
| AC-2 | No permissions | I am MEMBER of the project | POST `/api/projects/:id/members` | Receive 403 with `FORBIDDEN` |
| AC-3 | User is already a member | User already belongs to the project | POST `/api/projects/:id/members` with their email | Receive 409 with `MEMBER_ALREADY_EXISTS` |

#### US-10: Change member role
> *As a project OWNER, I want to change a member's role to adjust permissions.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful change | I am OWNER, member exists in project | PATCH `/api/projects/:id/members/:userId` with `{ role: "ADMIN" }` | Receive 200 with updated role |
| AC-2 | Not OWNER | I am ADMIN of the project | PATCH `/api/projects/:id/members/:userId` | Receive 403 |
| AC-3 | Change own role | — | PATCH `/api/projects/:id/members/:myUserId` (change my own role) | Receive 400 with `CANNOT_CHANGE_OWN_ROLE` |

#### US-11: Delete project
> *As an OWNER, I want to delete a project and all its content when I no longer need it.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful deletion | I am OWNER of the project | DELETE `/api/projects/:id` | Receive 200 + project, tasks and memberships deleted (cascade) |
| AC-2 | Not OWNER | I am ADMIN | DELETE `/api/projects/:id` | Receive 403 |
| AC-3 | Project doesn't exist | — | DELETE `/api/projects/non-existent-uuid` | Receive 404 |

---

### Epic 3 — Task management

#### US-12: Create task in a project
> *As a project member, I want to create tasks to define the work to be done.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Successful creation | I am a project member | POST `/api/projects/:id/tasks` with `{ title, priority }` | Receive 201 + task created with TODO status, position assigned |
| AC-2 | Empty title | I am a member | POST with `{ title: "" }` | Receive 400 |
| AC-3 | Assign to non-member | I am a member | POST with `{ assigneeId: "userId-not-a-member" }` | Receive 400 with `ASSIGNEE_NOT_MEMBER` |

#### US-13: List tasks with filters
> *As a project member, I want to filter tasks by status, priority or assignee to find what I need.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | No filters | 10 tasks in the project | GET `/api/projects/:id/tasks` | Receive 200 with all 10 tasks ordered by position |
| AC-2 | Filter by status | 5 TODO, 3 IN_PROGRESS, 2 DONE | GET `?status=TODO` | Receive only the 5 with TODO status |
| AC-3 | Combined filter | — | GET `?status=TODO&priority=HIGH` | Receive only those matching both |
| AC-4 | Pagination | 25 tasks | GET `?page=2&pageSize=10` | Receive 10 tasks + `meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 }` |
| AC-5 | Search by title | — | GET `?search=deploy` | Receive tasks whose title contains "deploy" |

#### US-14: Edit task
> *As the assigned member or OWNER/ADMIN, I want to edit a task to keep it updated.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Edit own | I am the task assignee | PATCH `/api/tasks/:id` with `{ status: "IN_PROGRESS" }` | Receive 200 with updated task |
| AC-2 | Edit as ADMIN | I am PROJECT ADMIN, not assignee | PATCH `/api/tasks/:id` | Receive 200 (ADMIN can edit any task) |
| AC-3 | No permissions | I'm not a project member | PATCH `/api/tasks/:id` | Receive 404 |
| AC-4 | Change assignee | I am ADMIN | PATCH `/api/tasks/:id` with `{ assigneeId: "other-member" }` | Receive 200 + assignee updated |

#### US-15: Delete task
> *As OWNER/ADMIN or task creator, I want to delete a task when it's no longer needed.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Delete as creator | I created the task | DELETE `/api/tasks/:id` | Receive 200 + task deleted |
| AC-2 | Delete as ADMIN | I am ADMIN, not creator | DELETE `/api/tasks/:id` | Receive 200 |
| AC-3 | No permissions | I am MEMBER, not creator | DELETE `/api/tasks/:id` | Receive 403 |

---

### Epic 4 — Quality and documentation

#### US-16: Interactive API documentation
> *As an API consumer, I want to access Swagger UI to explore endpoints without reading code.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Access docs | API is running | GET `/api-docs` | Receive functional Swagger UI with all endpoints documented |
| AC-2 | Spec downloadable | — | GET `/api-docs.json` | Receive OpenAPI spec in JSON |
| AC-3 | Testing from Swagger | — | Execute an endpoint from Swagger UI with a valid token | Request works and I receive the correct response |

#### US-17: Health check
> *As infrastructure/deploy, I want a health check endpoint to verify the service is alive.*

**Acceptance criteria:**

| # | Scenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Healthy service | API and DB are running | GET `/health` | Receive 200 with `{ status: "ok", timestamp }` |
| AC-2 | DB down | PostgreSQL is not responding | GET `/health` | Receive 503 with `{ status: "error" }` |

---

## 4. Permissions matrix by role

Summary table of what each role can do in the API. Useful as a quick reference and as an example of how RBAC is defined before implementation.

> **Note**: Auth operations are independent of project roles. Owner/Admin/Member only applies to Projects and Tasks.

| Operation | Unregistered | Registered | Owner | Admin | Member |
|---|:---:|:---:|:---:|:---:|:---:|
| **Auth** | | | | | |
| Register | ✅ | | | | |
| Login | | ✅ | | | |
| Renew session (refresh) | | ✅ | | | |
| Logout | | ✅ | | | |
| View own profile | | ✅ | | | |
| Edit own profile | | ✅ | | | |
| **Projects** | | | | | |
| Create project | | ✅ | | | |
| List my projects | | | ✅ | ✅ | ✅ |
| View project details | | | ✅ | ✅ | ✅ |
| Edit project | | | ✅ | ✅ | |
| Delete project | | | ✅ | | |
| Invite members | | | ✅ | ✅ | |
| Change member role | | | ✅ | | |
| Remove member | | | ✅ | | |
| **Tasks** | | | | | |
| Create task | | | ✅ | ✅ | ✅ |
| List tasks (with filters) | | | ✅ | ✅ | ✅ |
| View task details | | | ✅ | ✅ | ✅ |
| Edit own task | | | ✅ | ✅ | ✅ |
| Edit another's task | | | ✅ | ✅ | |
| Delete own task | | | ✅ | ✅ | ✅ |
| Delete another's task | | | ✅ | ✅ | |

**Business rules behind the table:**

- **Auth**: user operations, independent of project roles. Any registered user can perform them.
- **Registered** = any user with an account (literally any project role)
- **Owner** = Project owner. Can do everything except transfer their own role (CANNOT_CHANGE_OWN_ROLE)
- **Admin** = Task manager. Can invite members and manage tasks, but can't edit project settings or remove members
- **Member** = Basic collaborator. Can only view and edit their own assigned tasks
- **Visibility**: a user only sees projects they're members of and tasks within those projects (can't access other projects' tasks)
- **Cascade**: deleting a project deletes tasks + memberships (onDelete: Cascade)

---

## 5. Repository structure

```
taskflow-api/
├── .env.example               # documented variables (never the real .env)
├── .gitignore
├── package.json
├── tsconfig.json              # strict: true
├── README.md                  # what the buyer sees first
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                # demo data (user + example tasks)
├── src/
│   ├── server.ts              # HTTP bootstrap
│   ├── app.ts                 # Express app exported (testable with Supertest)
│   ├── config/
│   │   ├── env.ts             # env validation with Zod
│   │   └── passport.ts        # Passport config (strategies + serialize)
│   ├── routes/
│   │   ├── index.ts
│   │   ├── auth.routes.ts
│   │   ├── projects.routes.ts
│   │   └── tasks.routes.ts
│   ├── controllers/           # HTTP only: parse request, call service, respond
│   │   ├── auth.controller.ts
│   │   ├── project.controller.ts
│   │   └── task.controller.ts
│   ├── services/              # business logic (Prisma lives here)
│   │   ├── auth.service.ts
│   │   ├── project.service.ts
│   │   └── task.service.ts
│   ├── middlewares/
│   │   ├── authenticate.ts    # passport.authenticate('jwt') wrapper + req.user typing
│   │   ├── authorize.ts       # RBAC: owner/admin only, membership check
│   │   ├── validate.ts        # validate body/params/query with Zod
│   │   ├── errorHandler.ts    # ApiError → consistent JSON; rest → 500 logged
│   │   └── rateLimiter.ts
│   ├── schemas/               # Zod schemas per resource (input contracts)
│   │   ├── auth.schema.ts
│   │   ├── project.schema.ts
│   │   └── task.schema.ts
│   ├── utils/
│   │   ├── ApiError.ts        # error with status + code
│   │   └── asyncHandler.ts    # wraps async and passes to errorHandler
│   └── types/
│       └── express.d.ts       # typed Request.user
└── tests/
    ├── helpers/
    │   └── setup.ts           # test setup (createApp, prisma cleanup)
    ├── auth.test.ts
    ├── projects.test.ts
    └── tasks.test.ts
```

Layer rule: `routes → controllers → services → Prisma`. Controllers never touch the DB; services never respond to HTTP.

---

## 6. Data model (prisma/schema.prisma)

```
User        id (uuid), email (unique), name, passwordHash, createdAt, updatedAt
RefreshToken id, userId → User, tokenHash (unique), expiresAt, revokedAt, createdAt
Project     id (uuid), name, description?, ownerId → User, createdAt, updatedAt
ProjectMember projectId + userId (composite PK), role: OWNER | ADMIN | MEMBER, createdAt
Task        id (uuid), projectId → Project, createdById → User,
            assigneeId? → User, title, description?,
            status: TODO | IN_PROGRESS | DONE | CANCELLED (default TODO),
            priority: LOW | MEDIUM | HIGH | URGENT (default MEDIUM),
            dueDate?, position (int, ordering within project),
            createdAt, updatedAt
Indexes: Task(projectId, status), Task(assigneeId), RefreshToken(userId), User(email)
```

Rules:
- When creating a project, the owner is automatically added as `ProjectMember(OWNER)`.
- The owner can invite members (by email) and change roles; admin manages tasks; member only views/edits their assigned tasks.
- Deleting a project cascades task and membership deletion (onDelete: Cascade).

---

## 7. Endpoints

| Method | Route | Auth | Required role | Description |
|---|---|---|---|---|
| POST | `/api/auth/register` | — | — | Create user |
| POST | `/api/auth/login` | — | — | Access + refresh token |
| POST | `/api/auth/refresh` | refresh | — | Rotate tokens |
| POST | `/api/auth/logout` | refresh | — | Revoke refresh token |
| GET | `/api/auth/me` | access | — | Own profile |
| PATCH | `/api/auth/me` | access | — | Update name/password |
| GET | `/api/projects` | access | — | Projects I'm a member of |
| POST | `/api/projects` | access | — | Create project |
| GET | `/api/projects/:id` | access | member | Details + memberships |
| PATCH | `/api/projects/:id` | access | OWNER/ADMIN | Rename/description |
| DELETE | `/api/projects/:id` | access | OWNER | Delete project |
| POST | `/api/projects/:id/members` | access | OWNER/ADMIN | Invite by email |
| PATCH | `/api/projects/:id/members/:userId` | access | OWNER | Change role |
| DELETE | `/api/projects/:id/members/:userId` | access | OWNER | Remove member |
| GET | `/api/projects/:id/tasks` | access | member | List with filters (see §7) |
| POST | `/api/projects/:id/tasks` | access | member | Create task |
| GET | `/api/tasks/:id` | access | project member | Details |
| PATCH | `/api/tasks/:id` | access | member | Edit (validate assignee ∈ project) |
| DELETE | `/api/tasks/:id` | access | OWNER/ADMIN or creator | Delete |
| GET | `/health` | — | — | Health check |
| GET | `/api-docs` | — | — | Swagger UI |

Consistent response format: `{ "data": ... }` on success; `{ "error": { "code", "message", "details?" } }` on failure.

---

## 8. Details that make the difference

- **Spec-first via Zod**: schemas are written first, Swagger is generated from them, tests use them as source of truth.
- **Passport.js for auth**: strategy pattern (LocalStrategy + JwtStrategy) instead of custom JWT middleware. Cleaner, testable, and extensible to OAuth code.
- **Task filters in GET /tasks**: `status`, `priority`, `assigneeId`, `dueBefore`/`dueAfter`, `search` (title), `sortBy` (position, dueDate, createdAt), `page`/`pageSize` — all validated with Zod.
- **Stable pagination**: `{ data, meta: { page, pageSize, total, totalPages } }`.
- **Refresh tokens in DB** (hash) with rotation and revocation → proves you know what you're doing.
- **Rate limiting**: `/api/auth/*` 10 req/min per IP; general API 100 req/min.
- **Centralized error handler**: Zod errors → 400 with details; 404 if not found; 403 if no permission; 500 logged with pino, no stack leak.
- **Seed**: demo user + 2 projects + varied tasks → deploy looks alive when you open the API.
- **TDD commits**: git log shows red test → green test as evidence of the process.

---

## 9. Implementation order (4 days)

### Day 1 — Setup + skeleton + schemas

**TDD applies from here** — schemas are the first "tests" (contracts defined before implementation).

1. `npm init` + TypeScript strict + ESLint/Prettier + dotenv
2. `docker-compose.yml` with local Postgres (or local instance if you already have one)
3. Prisma init + complete schema + first migration + seed
4. `app.ts` with helmet/cors/express.json + `GET /health` + errorHandler + folder structure
5. **Zod schemas**: create `auth.schema.ts`, `project.schema.ts`, `task.schema.ts` with all input contracts
6. **Swagger setup**: configure `@asteasolutions/zod-to-openapi`, register schemas, generate `/api-docs`
7. Commit #1: `feat: project setup with Prisma schema and Zod contracts`

### Day 2 — Full auth (TDD + Passport)

```
For each endpoint: red test → implement → green test → commit
```

1. Auth tests written first (register, login, refresh, logout, me)
2. **Passport strategies**:
   - `LocalStrategy` (`passport-local`): receives email + password, searches user in Prisma, compares with bcrypt, returns user or error
   - `JwtStrategy` (`passport-jwt`): extracts token from `Authorization: Bearer <token>` header, verifies signature, searches user, injects into `req.user`
3. `auth.service` (register, generateTokens, refresh, logout — business logic without Passport) + controllers + routes
4. `config/passport.ts`: register both strategies + export initialized `passport`
5. `middlewares/authenticate.ts`: clean wrapper of `passport.authenticate('jwt', ...)` with `req.user` typing
6. `auth.routes.ts`: POST `/login` uses `passport.authenticate('local')`, rest uses `authenticate` middleware
7. Refactor and verify all tests pass
8. Commit #2: `feat: JWT auth with Passport strategies and refresh token rotation`

**Why Passport and not manual JWT:**
- `passport-local` handles user lookup + password comparison in one place (strategy)
- `passport-jwt` extracts and verifies the token automatically, no custom verification middleware needed
- The strategy pattern is extensible: if you need OAuth (Google, GitHub) tomorrow, you add a strategy without touching the rest
- It's what most production Express backends use — buyers who review the code recognize it

### Day 3 — Projects + tasks + RBAC (TDD)

```
For each endpoint: red test → implement → green test → commit
```

1. Project tests written first (CRUD + memberships + permissions)
2. Projects: CRUD + memberships + `authorize` middleware
3. Task tests written first (CRUD + filters + pagination + permissions)
4. Tasks: CRUD + filters + pagination + assignee validation
5. Commit #3: `feat: projects and tasks with RBAC`

### Day 4 — Hardening + deploy + presentation

1. Full integration tests (end-to-end flows: register → create project → create task → filter)
2. Rate limiters + security review (helmet, scoped CORS)
3. **Deploy**: Render (web service + free Postgres) or Railway; environment variables in the panel
4. Verify Swagger accessible on deploy (`/api-docs`)
5. Polished README: stack, features, approach (spec-first + TDD), endpoints, deploy link, Swagger screenshots
6. Loom video 2-3 min: code walkthrough + live API demo
7. Commit #4: `docs: README and deployment`

---

## 10. Definition of "done"

- [ ] `npm test` passes (auth + projects + tasks) with no broken tests
- [ ] `npm run build` compiles with no errors or `any`
- [ ] Swagger accessible on deploy (`/api-docs`) with all endpoints
- [ ] Live deploy responding (example button in README)
- [ ] README with stack, features, spec-first + TDD approach, endpoints, and screenshot
- [ ] Public GitHub repo with clean commits (4+)
- [ ] Loom video uploaded → link for Fiverr portfolio

---

## 11. Don'ts

- No `as any` / `@ts-ignore` (a client will see the repo)
- Never commit `.env`
- Don't mix JS and TS in the repo
- Don't copy-paste code without understanding it (you'll be asked about it in an interview/order)
- Don't move to Project 2 without finishing this checklist
- Don't implement without a prior test (no test = no commit)

---

## 12. Next step

Plan approved → **Day 1** (setup + schema + Zod schemas + Swagger). Execute in `~/dev/fiverr-freelancer/taskflow-api` to keep everything together.
