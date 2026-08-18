# TaskFlow API

REST API for task management with projects, roles, and JWT authentication.

## Tech Stack

- **Runtime**: Node.js 20 LTS+
- **Framework**: Express 5
- **Language**: TypeScript (strict mode)
- **ORM**: Prisma 5
- **Database**: PostgreSQL
- **Auth**: Passport.js + JWT (access + refresh tokens)
- **Validation**: Zod
- **Testing**: Jest + Supertest
- **Docs**: Swagger/OpenAPI via @asteasolutions/zod-to-openapi

## Prisma Version

> **Prisma 5.x**: We use Prisma 5 instead of 7 for stability. Prisma 7 has breaking changes that require `prisma.config.ts` and a major refactor. For a portfolio project, reliability is priority.

## Quick Start

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run tests
npm test

# Start development server
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Run production server |
| `npm test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed database |

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT access tokens (min 16 chars)
- `JWT_REFRESH_SECRET` - Secret for refresh tokens (min 16 chars)

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:3000/api-docs
- OpenAPI JSON: http://localhost:3000/api-docs.json
- Health check: http://localhost:3000/health

## License

ISC
