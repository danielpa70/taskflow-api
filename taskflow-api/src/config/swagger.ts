import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { extendZodWithOpenApi, OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { RegisterSchema, LoginSchema } from '../schemas/auth.schema';

// Extend Zod with OpenAPI methods
extendZodWithOpenApi(z);

// ─── Registry ──────────────────────────────────────────────────────────────────

export const registry = new OpenAPIRegistry();

// ─── Common Schemas ────────────────────────────────────────────────────────────

const ErrorSchema = registry.register('Error', z.object({
  code: z.string(),
  message: z.string(),
  details: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
}));

// ─── Register Route Schemas ────────────────────────────────────────────────────

// Health
registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'Health check',
  responses: {
    200: {
      description: 'Service is healthy',
      content: {
        'application/json': {
          schema: z.object({
            status: z.literal('ok'),
            timestamp: z.string().datetime(),
          }),
        },
      },
    },
  },
});

// Auth - Register
registry.registerPath({
  method: 'post',
  path: '/api/auth/register',
  tags: ['Auth'],
  summary: 'Register a new user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: RegisterSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'User created successfully',
    },
    400: {
      description: 'Validation error',
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
    },
    409: {
      description: 'Email already exists',
    },
  },
});

// Auth - Login
registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  tags: ['Auth'],
  summary: 'Login and get tokens',
  request: {
    body: {
      content: {
        'application/json': {
          schema: LoginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Login successful',
    },
    401: {
      description: 'Invalid credentials',
    },
  },
});

// ─── Generate OpenAPI Document ─────────────────────────────────────────────────

export function generateOpenAPIDoc() {
  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'TaskFlow API',
      version: '1.0.0',
      description: 'REST API for task management with projects, roles, and JWT authentication',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
  });
}

// ─── Setup Swagger UI ──────────────────────────────────────────────────────────

export function setupSwagger(app: Express) {
  const openapiDoc = generateOpenAPIDoc();
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));
  app.get('/api-docs.json', (_req, res) => {
    res.json(openapiDoc);
  });
}
