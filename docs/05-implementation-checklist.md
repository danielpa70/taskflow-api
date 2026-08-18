# TaskFlow API — Implementation Checklist

> Last updated: 2026-08-17

## Day 1: Project Setup ✅

- [x] Initialize npm project + install dependencies
- [x] tsconfig.json (strict mode)
- [x] ESLint (flat config) + Prettier
- [x] .env.example + .gitignore + .prettierignore
- [x] docker-compose.yml (PostgreSQL 16)
- [x] Zod env validation (`src/config/env.ts`)
- [x] Prisma schema (User, RefreshToken, Project, ProjectMember, Task)
- [x] Seed script with demo data
- [x] Folder structure (config, routes, controllers, services, middlewares, schemas, utils, types)
- [x] app.ts (Express + helmet + cors + rate-limit)
- [x] server.ts (graceful shutdown)
- [x] Health check endpoint (`GET /health`)
- [x] Error handler middleware
- [x] ApiError utility class
- [x] asyncHandler utility
- [x] Zod input schemas (auth, project, task)
- [x] Swagger/OpenAPI setup (`@asteasolutions/zod-to-openapi` v7)
- [x] Build + lint + test verification
- [x] Git init + initial commit
- [x] Database ERD (Mermaid) → `docs/04-database-erd.md`
- [x] Fix permissions matrix in plan docs (ES + EN)

### Day 1 Tests (Infrastructure)

- [x] `tests/schemas/auth.schema.test.ts` — Register, Login, Refresh, Logout, UpdateProfile schemas (~6 tests)
- [x] `tests/schemas/project.schema.test.ts` — CreateProject, UpdateProject, AddMember, UpdateMemberRole schemas (~4 tests)
- [x] `tests/schemas/task.schema.test.ts` — CreateTask, UpdateTask, TaskFilter schemas (~4 tests)
- [x] `tests/health.test.ts` — GET /health returns 200 + JSON (~1 test)
- [x] `tests/errorHandler.test.ts` — ZodError, ApiError, generic error formatting (~3 tests)

## Day 2: Auth (TDD) 🔲

### Phase 1: Test Infrastructure
- [ ] Create test helpers — DB test config, fixtures, utilities
- [ ] Write Register tests (US-01) — 4 scenarios (AC-1 to AC-4)
- [ ] Run tests → Red ✅ (should fail)

### Phase 2: Implement Register
- [ ] Implement auth service — register function
- [ ] Implement auth controller + routes — POST /api/auth/register
- [ ] Run tests → Green ✅
- [ ] Commit: `feat(auth): register endpoint with tests (US-01)`

### Phase 3: Login (US-02)
- [ ] Write Login tests — 3 scenarios
- [ ] Run tests → Red
- [ ] Implement login — service + controller + Passport local strategy
- [ ] Run tests → Green
- [ ] Commit: `feat(auth): login endpoint with tests (US-02)`

### Phase 4: Refresh + Logout (US-03, US-04)
- [ ] Write Refresh tests — 3 scenarios
- [ ] Run tests → Red
- [ ] Implement refresh — token rotation
- [ ] Run tests → Green
- [ ] Write Logout tests — 2 scenarios
- [ ] Run tests → Red
- [ ] Implement logout — token revocation
- [ ] Run tests → Green
- [ ] Commit: `feat(auth): refresh + logout with tests (US-03, US-04)`

### Phase 5: Profile (US-05)
- [ ] Write Profile tests — 3 scenarios (GET + PATCH + no auth)
- [ ] Run tests → Red
- [ ] Implement profile endpoints
- [ ] Run tests → Green
- [ ] Commit: `feat(auth): profile endpoints with tests (US-05)`

### Phase 6: Passport JWT + Integration
- [ ] Configure Passport JWT strategy — route protection
- [ ] Full integration tests — register → login → refresh → me → logout flow
- [ ] Final refactor
- [ ] Commit: `feat(auth): JWT strategy + integration tests`

## Day 3: Projects + Tasks (TDD) 🔲

### Projects
- [ ] `GET /api/projects` — list user's projects
- [ ] `POST /api/projects` — create project (owner = creator)
- [ ] `GET /api/projects/:id` — get project (member only)
- [ ] `PATCH /api/projects/:id` — update project (owner/admin)
- [ ] `DELETE /api/projects/:id` — delete project (owner only)

### Project Members
- [ ] `POST /api/projects/:id/members` — add member (owner/admin)
- [ ] `PATCH /api/projects/:id/members/:userId` — change role (owner only)
- [ ] `DELETE /api/projects/:id/members/:userId` — remove member (owner/admin)

### Tasks
- [ ] `GET /api/projects/:id/tasks` — list tasks (with filters + pagination)
- [ ] `POST /api/projects/:id/tasks` — create task
- [ ] `GET /api/tasks/:id` — get task
- [ ] `PATCH /api/tasks/:id` — update task
- [ ] `DELETE /api/tasks/:id` — delete task (owner/admin of project)

### Tests
- [ ] Project CRUD tests
- [ ] Member management tests
- [ ] Task CRUD tests
- [ ] Permission/role tests

## Day 4: Polish + Deploy Prep 🔲

- [ ] Final integration testing
- [ ] API documentation review (Swagger UI)
- [ ] Error response format consistency check
- [ ] Rate limiting tuning
- [ ] README.md for taskflow-api
- [ ] Render/Railway deploy configuration
- [ ] Environment variables setup for production
- [ ] Final git commit + tag

---

## Progress Summary

| Day | Status | Tasks |
|-----|--------|-------|
| Day 1 | ✅ Complete | 21/21 |
| Day 1 Tests | ✅ Complete | 5/5 |
| Day 2 | 🔲 Pending | 0/30 |
| Day 3 | 🔲 Pending | 0/13 |
| Day 4 | 🔲 Pending | 0/8 |
| **Total** | **36%** | **26/77** |
