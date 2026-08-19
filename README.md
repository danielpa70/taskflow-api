# TaskFlow API

A production-ready REST API for task management built with Node.js, Express, TypeScript, and PostgreSQL.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-green?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-53%20passing-brightgreen)

## Features

- **JWT Authentication** — Access + refresh token rotation with Passport.js
- **Role-Based Access Control** — Owner/Admin/Member roles per project
- **Zod Validation** — Single source of truth for validation, types, and Swagger
- **Prisma ORM** — Type-safe database access with PostgreSQL
- **Swagger/OpenAPI** — Auto-generated API documentation
- **TDD Methodology** — Tests written before implementation (Red → Green → Refactor)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20 LTS |
| Framework | Express 5 |
| Language | TypeScript (strict mode) |
| ORM | Prisma 5 |
| Database | PostgreSQL |
| Auth | Passport.js + JWT |
| Validation | Zod |
| Testing | Jest + Supertest |
| Docs | Swagger/OpenAPI |

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/taskflow-api.git
cd taskflow-api

# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run tests
npm test

# Start development server
npm run dev
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new account |
| POST | `/api/auth/login` | Get access + refresh tokens |
| POST | `/api/auth/refresh` | Rotate refresh token |
| POST | `/api/auth/logout` | Revoke refresh token |
| GET | `/api/auth/me` | Get current user profile |
| PATCH | `/api/auth/me` | Update profile |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PATCH | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects/:id/tasks` | List tasks with filters |
| POST | `/api/projects/:id/tasks` | Create task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

## Project Structure

```
taskflow-api/
├── src/
│   ├── config/          # Environment, Swagger setup
│   ├── middlewares/      # Error handler, auth middleware
│   ├── routes/          # Express routers
│   ├── schemas/         # Zod validation schemas
│   ├── services/        # Business logic
│   ├── controllers/     # HTTP handlers
│   └── utils/           # ApiError, asyncHandler
├── tests/
│   ├── schemas/         # Schema validation tests
│   ├── health.test.ts   # Health check tests
│   └── errorHandler.test.ts
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Demo data
└── docs/
    ├── 04-database-erd.md      # Entity-Relationship diagram
    └── 05-implementation-checklist.md
```

## Database Schema

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar name
        varchar password_hash
        timestamp created_at
        timestamp updated_at
    }

    REFRESH_TOKENS {
        uuid id PK
        varchar token_hash UK
        uuid user_id FK
        timestamp expires_at
        timestamp revoked_at
        timestamp created_at
    }

    PROJECTS {
        uuid id PK
        varchar name
        text description
        uuid owner_id FK
        timestamp created_at
        timestamp updated_at
    }

    PROJECT_MEMBERS {
        uuid project_id FK,PK
        uuid user_id FK,PK
        enum role
        timestamp created_at
    }

    TASKS {
        uuid id PK
        uuid project_id FK
        uuid created_by_id FK
        uuid assignee_id FK
        varchar title
        text description
        enum status
        enum priority
        timestamp due_date
        int position
        timestamp created_at
        timestamp updated_at
    }

    USERS ||--o{ REFRESH_TOKENS : "has"
    USERS ||--o{ PROJECTS : "owns"
    USERS ||--o{ PROJECT_MEMBERS : "membership"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has members"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "creates"
    USERS |o--o{ TASKS : "assigned to"
```

## Development

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Lint code
npm run lint

# Format code
npm run format

# Build for production
npm run build
```

## License

MIT
