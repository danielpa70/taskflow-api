# Plan Proyecto 1 — TaskFlow API (spec-work)

**Fecha**: 2026-08-17 (v3 — con Passport.js para auth)
**Estado**: Plan listo · Sin implementar
**Objetivo**: REST API completa en Node.js/Express/TypeScript que servirá como (a) portafolio demostrable, (b) base para el Proyecto 2 (frontend) y (c) demostración de calidad para el Gig 1.

---

## 1. Alcance

Una API de gestión de tareas con **usuarios, proyectos y tareas**, con autenticación JWT, roles dentro de proyectos, validación, tests, documentación Swagger y deploy. Suficientemente rica para demostrar las 6 promesas del gig, sin sobre-ingeniería.

**Qué vende esta demo** (mapeo contra el copy del gig):
- REST API con Node/Express/TypeScript ✅
- Diseño de base de datos (PostgreSQL) ✅
- Auth JWT + RBAC por roles ✅
- Validación, manejo de errores, seguridad ✅
- Swagger/OpenAPI ✅
- Tests + código tipado ✅

---

## 2. Stack y decisiones técnicas

| Decisión | Elección | Por qué |
|---|---|---|
| Runtime | Node.js 20 LTS+ | Estable, estándar |
| Framework | Express | El que se vende en el gig |
| Lenguaje | TypeScript strict | Promesa del perfil |
| ORM | **Prisma** | Migraciones + tipado automático; lo más común en gigs backend |
| BD | PostgreSQL | Promesa del gig; Render/Railway lo ofrecen gratis |
| Validación + contratos | **Zod** | Schemas como fuente de verdad: validación + tipos + Swagger en uno |
| Auth | **Passport.js** + JWT (access 15 min + refresh 7 días) | Estándar de la industria en Express; strategy pattern = código más limpio y testeable |
| Auth strategies | `passport-local` (login) + `passport-jwt` (verificación de rutas) | Dos strategies separadas: una para credential matching, otra para token verification |
| Passwords | bcrypt (via Passport local) | Estándar, Passport lo maneja internamente |
| Tests | Jest + Supertest | TDD: tests antes de implementar |
| Docs | **Spec-first** via Zod + `@asteasolutions/zod-to-openapi` | Swagger generado de los schemas, no escrito a mano |
| Seguridad | helmet + cors + express-rate-limit | Checklist básico esperado |
| Logs | pino | Nivel producción, se nota |
| Lint/format | ESLint + Prettier | Código impecable en GitHub |

### 2.1 Decisiones de arquitectura

**Estructura: capas finas por módulo, sin Clean Architecture.**

Para una API de 10-15 endpoints, Clean Architecture (use-cases, repository interfaces, domain entities separados) es overkill. Se necesita algo ordenado y claro, no enterprise.

```
Regla de capas: routes → controllers → services → Prisma
Controllers: solo HTTP (parsear request, llamar service, responder)
Services: lógica de negocio + acceso a BD via Prisma
Nunca: controllers tocan BD, services responden HTTP
```

**Por qué no Clean Architecture:**
- Agrega capas innecesarias para este volumen de endpoints
- El comprador de Fiverr no evalúa patrones de diseño; evalúa: ¿funciona? ¿está documentado? ¿tiene tests?
- Se ve limpio en el repo sin necesidad de 15 carpetas abstractas
- Si un cliente pide refactor enterprise después, se sabe hacer — pero no se necesita para vender

**Módulos autocontenidos:** cada módulo (auth, projects, tasks) agrupa sus routes, controllers, services y schemas. No hay shared/domain/infrastructure.

### 2.2 Zod como contrato central

Los schemas Zod son **la fuente de verdad del proyecto**. Un solo schema alimenta:

| Capa | Cómo se usa |
|---|---|
| Validación de entrada | `schema.parse(req.body)` en middleware o controller |
| Tipos TypeScript | `z.infer<typeof schema>` — el tipo se genera, nunca se define aparte |
| Swagger/OpenAPI | `@asteasolutions/zod-to-openapi` convierte schemas a OpenAPI automáticamente |
| Tests | Los mismos schemas se usan para generar datos de test válidos/inválidos |

```typescript
// Ejemplo: un schema define contrato + tipo + swagger
export const CreateTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().datetime().optional(),
});

export type CreateTaskDTO = z.infer<typeof CreateTaskSchema>;
// ↑ Nunca defines el tipo aparte. Nunca se desincroniza.
```

> **Nota**: no llamar a todo "value objects" si no lo son estrictamente. Los schemas Zod actúan como contratos de entrada. Los value objects reales (Money, Email, Priority) tienen comportamiento — aquí los schemas validan y tipan, que es lo que se necesita.

### 2.3 Metodología: Spec-first + TDD

**Spec-first**: se define qué hace la API (OpenAPI via schemas Zod) antes de implementar. No es un proceso pesado — es:

1. Los schemas Zod se escriben primero (contratos de entrada)
2. Swagger se genera de esos schemas (documentación desde el día 1)
3. Los tests se escriben contra los schemas y endpoints definidos
4. La implementación llena los tests de verde

**TDD**: cada endpoint sigue el ciclo rojo → verde → refactor:

```
1. Escribir test que falla (rojo)
2. Implementar mínimo para que pase (verde)
3. Refactorizar con confianza (el test protege)
4. Commit con ambos: test + implementación
```

**Qué se refleja en el repo:**
- Schemas Zod como punto de partida (antes de controllers/services)
- Swagger funcional desde la primera feature
- Commits que muestran tests rojos → verdes
- README que documenta el enfoque ("spec-first with TDD")
- `npm test` + `npm run test:cov` como scripts estándar

---

## 3. User Stories con criterios de aceptación

Las user stories definen **qué** se construye en lenguaje de negocio. Los criterios de aceptación (Given/When/Then) definen **cómo** se verifica. Esto es lo primero que se le muestra a un comprador: "así definimos antes de construir".

### Épica 1 — Autenticación y gestión de usuarios

#### US-01: Registro de usuario
> *Como usuario nuevo, quiero crear una cuenta con email y contraseña para poder acceder a la API.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Registro exitoso | No existo en el sistema | POST `/api/auth/register` con email válido y password ≥ 8 chars | Recibo 201 + usuario creado (sin passwordHash) + access token + refresh token |
| AC-2 | Email duplicado | Ya existe un usuario con `test@mail.com` | POST `/api/auth/register` con `test@mail.com` | Recibo 409 con `USER_ALREADY_EXISTS` |
| AC-3 | Email inválido | — | POST `/api/auth/register` con `not-an-email` | Recibo 400 con error de validación en campo email |
| AC-4 | Password débil | — | POST `/api/auth/register` con password de 3 caracteres | Recibo 400 con error de validación en campo password |

#### US-02: Inicio de sesión
> *Como usuario registrado, quiero iniciar sesión con mi email y contraseña para obtener un token de acceso.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Login exitoso | Existe usuario con credenciales válidas | POST `/api/auth/login` con email + password correctos | Recibo 200 + access token (15 min) + refresh token (7 días) |
| AC-2 | Credenciales incorrectas | Existe usuario | POST `/api/auth/login` con password incorrecta | Recibo 401 con `INVALID_CREDENTIALS` |
| AC-3 | Email no registrado | — | POST `/api/auth/login` con email inexistente | Recibo 401 con `INVALID_CREDENTIALS` (mismo error, no filtrar si el email existe) |

#### US-03: Renovación de sesión
> *Como usuario autenticado, quiero renovar mi access token sin volver a iniciar sesión para mantener mi sesión activa.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Refresh exitoso | Tengo un refresh token válido | POST `/api/auth/refresh` con refresh token | Recibo nuevo access token + nuevo refresh token (rotación) |
| AC-2 | Refresh expirado | Mi refresh token expiró | POST `/api/auth/refresh` con refresh token expirado | Recibo 401 con `TOKEN_EXPIRED` |
| AC-3 | Refresh revocado | Mi refresh token fue revocado (logout previo) | POST `/api/auth/refresh` con refresh token revocado | Recibo 401 con `TOKEN_REVOKED` |

#### US-04: Cierre de sesión
> *Como usuario autenticado, quiero cerrar mi sesión para que mi refresh token deje de funcionar.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Logout exitoso | Tengo un refresh token válido | POST `/api/auth/logout` con refresh token | Recibo 200 + refresh token revocado en BD |
| AC-2 | Token ya revocado | Ya hice logout | POST `/api/auth/logout` con el mismo refresh token | Recibo 200 (idempotente, no error) |

#### US-05: Ver y editar perfil
> *Como usuario autenticado, quiero ver y actualizar mi información personal.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Ver perfil | Estoy autenticado | GET `/api/auth/me` con access token válido | Recibo 200 con mi perfil (id, email, name, createdAt) |
| AC-2 | Actualizar nombre | Estoy autenticado | PATCH `/api/auth/me` con `{ name: "Nuevo nombre" }` | Recibo 200 con nombre actualizado |
| AC-3 | Sin autenticación | — | GET `/api/auth/me` sin token | Recibo 401 con `UNAUTHORIZED` |

---

### Épica 2 — Gestión de proyectos

#### US-06: Crear proyecto
> *Como usuario autenticado, quiero crear un proyecto para organizar tareas con un equipo.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Creación exitosa | Estoy autenticado | POST `/api/projects` con `{ name: "Mi proyecto" }` | Recibo 201 + proyecto creado + soy OWNER en ProjectMember |
| AC-2 | Nombre vacío | Estoy autenticado | POST `/api/projects` con `{ name: "" }` | Recibo 400 con error de validación |
| AC-3 | Sin autenticación | — | POST `/api/projects` sin token | Recibo 401 |

#### US-07: Listar mis proyectos
> *Como usuario autenticado, quiero ver los proyectos donde soy miembro para navegar entre ellos.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Proyectos existentes | Soy miembro de 3 proyectos | GET `/api/projects` | Recibo 200 con lista de los 3 proyectos (incluyo mi rol en cada uno) |
| AC-2 | Sin proyectos | No soy miembro de ningún proyecto | GET `/api/projects` | Recibo 200 con lista vacía `{ data: [] }` |

#### US-08: Ver detalle de proyecto
> *Como miembro de un proyecto, quiero ver su información y lista de miembros.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Soy miembro | Soy miembro del proyecto | GET `/api/projects/:id` | Recibo 200 con proyecto + miembros con sus roles |
| AC-2 | No soy miembro | No pertenezco al proyecto | GET `/api/projects/:id` | Recibo 404 (no revelar existencia) |

#### US-09: Invitar miembros al proyecto
> *Como OWNER o ADMIN de un proyecto, quiero invitar a otros usuarios por email para que colaboren.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Invitación exitosa | Soy OWNER del proyecto, el usuario existe | POST `/api/projects/:id/members` con `{ email, role: "MEMBER" }` | Recibo 201 + miembro agregado con el rol indicado |
| AC-2 | Sin permisos | Soy MEMBER del proyecto | POST `/api/projects/:id/members` | Recibo 403 con `FORBIDDEN` |
| AC-3 | Usuario ya es miembro | El usuario ya pertenece al proyecto | POST `/api/projects/:id/members` con su email | Recibo 409 con `MEMBER_ALREADY_EXISTS` |

#### US-10: Cambiar rol de miembro
> *Como OWNER de un proyecto, quiero cambiar el rol de un miembro para ajustar permisos.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Cambio exitoso | Soy OWNER, el miembro existe en el proyecto | PATCH `/api/projects/:id/members/:userId` con `{ role: "ADMIN" }` | Recibo 200 con rol actualizado |
| AC-2 | No soy OWNER | Soy ADMIN del proyecto | PATCH `/api/projects/:id/members/:userId` | Recibo 403 |
| AC-3 | Cambiar rol propio | — | PATCH `/api/projects/:id/members/:miUserId` (cambiar mi propio rol) | Recibo 400 con `CANNOT_CHANGE_OWN_ROLE` |

#### US-11: Borrar proyecto
> *Como OWNER, quiero eliminar un proyecto y todo su contenido cuando ya no lo necesito.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Borrado exitoso | Soy OWNER del proyecto | DELETE `/api/projects/:id` | Recibo 200 + proyecto, tareas y membresías eliminados (cascade) |
| AC-2 | No soy OWNER | Soy ADMIN | DELETE `/api/projects/:id` | Recibo 403 |
| AC-3 | Proyecto no existe | — | DELETE `/api/projects/uuid-inexistente` | Recibo 404 |

---

### Épica 3 — Gestión de tareas

#### US-12: Crear tarea en un proyecto
> *Como miembro de un proyecto, quiero crear tareas para definir el trabajo a realizar.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Creación exitosa | Soy miembro del proyecto | POST `/api/projects/:id/tasks` con `{ title, priority }` | Recibo 201 + tarea creada con status TODO, position asignado |
| AC-2 | Título vacío | Soy miembro | POST con `{ title: "" }` | Recibo 400 |
| AC-3 | Asignar a no miembro | Soy miembro | POST con `{ assigneeId: "userId-que-no-es-miembro" }` | Recibo 400 con `ASSIGNEE_NOT_MEMBER` |

#### US-13: Listar tareas con filtros
> *Como miembro de un proyecto, quiero filtrar tareas por estado, prioridad o responsable para encontrar lo que necesito.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Sin filtros | 10 tareas en el proyecto | GET `/api/projects/:id/tasks` | Recibo 200 con las 10 tareas ordenadas por position |
| AC-2 | Filtro por status | 5 TODO, 3 IN_PROGRESS, 2 DONE | GET `?status=TODO` | Recibo solo las 5 con status TODO |
| AC-3 | Filtro combinado | — | GET `?status=TODO&priority=HIGH` | Recibo solo las que cumplen ambos |
| AC-4 | Paginación | 25 tareas | GET `?page=2&pageSize=10` | Recibo 10 tareas + `meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 }` |
| AC-5 | Búsqueda por título | — | GET `?search=deploy` | Recibo tareas cuyo título contiene "deploy" |

#### US-14: Editar tarea
> *Como miembro asignado o OWNER/ADMIN, quiero editar una tarea para mantenerla actualizada.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Editar propio | Soy el assignee de la tarea | PATCH `/api/tasks/:id` con `{ status: "IN_PROGRESS" }` | Recibo 200 con tarea actualizada |
| AC-2 | Editar como ADMIN | Soy ADMIN del proyecto, no soy assignee | PATCH `/api/tasks/:id` | Recibo 200 (ADMIN puede editar cualquier tarea) |
| AC-3 | Sin permisos | No soy miembro del proyecto | PATCH `/api/tasks/:id` | Recibo 404 |
| AC-4 | Cambiar assignee | Soy ADMIN | PATCH `/api/tasks/:id` con `{ assigneeId: "otro-miembro" }` | Recibo 200 + assignee actualizado |

#### US-15: Eliminar tarea
> *Como OWNER/ADMIN o creador de la tarea, quiero eliminarla cuando ya no es necesaria.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Eliminar como creador | Creé la tarea | DELETE `/api/tasks/:id` | Recibo 200 + tarea eliminada |
| AC-2 | Eliminar como ADMIN | Soy ADMIN, no soy creador | DELETE `/api/tasks/:id` | Recibo 200 |
| AC-3 | Sin permisos | Soy MEMBER, no soy creador | DELETE `/api/tasks/:id` | Recibo 403 |

---

### Épica 4 — Calidad y documentación

#### US-16: Documentación interactiva de la API
> *Como consumidor de la API, quiero acceder a Swagger UI para explorar los endpoints sin leer código.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Acceso a docs | La API está corriendo | GET `/api-docs` | Recibo Swagger UI funcional con todos los endpoints documentados |
| AC-2 | Spec descargable | — | GET `/api-docs.json` | Recibo el spec OpenAPI en JSON |
| AC-3 | Probando desde Swagger | — | Ejecuto un endpoint desde Swagger UI con token válido | La request funciona y recibo la respuesta correcta |

#### US-17: Health check
> *Como infraestructura/deploy, quiero un endpoint de health check para verificar que el servicio está vivo.*

**Criterios de aceptación:**

| # | Escenario | Given | When | Then |
|---|---|---|---|---|
| AC-1 | Servicio sano | La API y BD están corriendo | GET `/health` | Recibo 200 con `{ status: "ok", timestamp }` |
| AC-2 | BD caída | PostgreSQL no responde | GET `/health` | Recibo 503 con `{ status: "error" }` |

---

## 4. Matriz de permisos por rol

Tabla resumen de qué puede hacer cada rol en la API. Útil como referencia rápida y como ejemplo de cómo se define el RBAC antes de implementar.

> **Nota**: las operaciones de Auth son independientes de los roles de proyecto. Owner/Admin/Miembro solo aplica a Proyectos y Tareas.

| Operación | No registrado | Registrado | Owner | Admin | Member |
|---|:---:|:---:|:---:|:---:|:---:|
| **Auth** | | | | | |
| Registrarse | ✅ | | | | |
| Iniciar sesión | | ✅ | | | |
| Renovar sesión (refresh) | | ✅ | | | |
| Cerrar sesión (logout) | | ✅ | | | |
| Ver perfil propio | | ✅ | | | |
| Editar perfil propio | | ✅ | | | |
| **Proyectos** | | | | | |
| Crear proyecto | | ✅ | | | |
| Listar mis proyectos | | | ✅ | ✅ | ✅ |
| Ver detalle de proyecto | | | ✅ | ✅ | ✅ |
| Editar proyecto | | | ✅ | ✅ | |
| Borrar proyecto | | | ✅ | | |
| Invitar miembros | | | ✅ | ✅ | |
| Cambiar rol de miembro | | | ✅ | | |
| Quitar miembro | | | ✅ | | |
| **Tareas** | | | | | |
| Crear tarea | | | ✅ | ✅ | ✅ |
| Listar tareas (con filtros) | | | ✅ | ✅ | ✅ |
| Ver detalle de tarea | | | ✅ | ✅ | ✅ |
| Editar tarea propia | | | ✅ | ✅ | ✅ |
| Editar tarea de otro | | | ✅ | ✅ | |
| Borrar tarea propia | | | ✅ | ✅ | ✅ |
| Borrar tarea de otro | | | ✅ | ✅ | |

**Reglas de negocio detrás de la tabla:**

- **Auth**: operaciones de usuario, no dependen de roles de proyecto. Cualquier usuario registrado puede hacerlas.
- **Registrado** = cualquier usuario con cuenta (literalmente cualquier rol de proyecto)
- **Owner** = Dueño del proyecto. Puede todo excepto transferir su propio rol (CANNOT_CHANGE_OWN_ROLE)
- **Admin** = Gestor de tareas. Puede invitar miembros y gestionar tareas, pero no editar configuración del proyecto ni quitar miembros
- **Member** = Colaborador básico. Solo ve y edita sus propias tareas asignadas
- **Visibilidad**: un usuario solo ve proyectos donde es miembro y tareas de esos proyectos (no puede acceder a proyectos ajenos)
- **Cascada**: borrar un proyecto elimina tareas + membresías (onDelete: Cascade)

---

## 5. Estructura del repositorio

```
taskflow-api/
├── .env.example               # variables documentadas (nunca el .env real)
├── .gitignore
├── package.json
├── tsconfig.json              # strict: true
├── README.md                  # lo que el cliente va a ver primero
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                # datos demo (usuario + tareas de ejemplo)
├── src/
│   ├── server.ts              # bootstrap HTTP
│   ├── app.ts                 # app Express exportada (testeable con Supertest)
│   ├── config/
│   │   ├── env.ts             # validación de env con Zod
│   │   └── passport.ts        # configuración de Passport (strategies + serialize)
│   ├── routes/
│   │   ├── index.ts
│   │   ├── auth.routes.ts
│   │   ├── projects.routes.ts
│   │   └── tasks.routes.ts
│   ├── controllers/           # solo HTTP: parsear request, llamar service, responder
│   │   ├── auth.controller.ts
│   │   ├── project.controller.ts
│   │   └── task.controller.ts
│   ├── services/              # lógica de negocio (Prisma vive aquí)
│   │   ├── auth.service.ts
│   │   ├── project.service.ts
│   │   └── task.service.ts
│   ├── middlewares/
│   │   ├── authenticate.ts    # wrapper de passport.authenticate('jwt') + tipado de req.user
│   │   ├── authorize.ts       # RBAC: solo admin/owner, membresía
│   │   ├── validate.ts        # valida body/params/query con Zod
│   │   ├── errorHandler.ts    # ApiError → JSON consistente; el resto → 500 logueado
│   │   └── rateLimiter.ts
│   ├── schemas/               # esquemas Zod por recurso (contratos de entrada)
│   │   ├── auth.schema.ts
│   │   ├── project.schema.ts
│   │   └── task.schema.ts
│   ├── utils/
│   │   ├── ApiError.ts        # error con status + code
│   │   └── asyncHandler.ts    # envuelve async y pasa a errorHandler
│   └── types/
│       └── express.d.ts       # Request.user tipado
└── tests/
    ├── helpers/
    │   └── setup.ts           # setup de test (createApp, prisma cleanup)
    ├── auth.test.ts
    ├── projects.test.ts
    └── tasks.test.ts
```

Regla de capas: `routes → controllers → services → Prisma`. Controllers nunca tocan la BD; services nunca responden HTTP.

---

## 6. Modelo de datos (prisma/schema.prisma)

```
User        id (uuid), email (único), name, passwordHash, createdAt, updatedAt
RefreshToken id, userId → User, tokenHash (único), expiresAt, revokedAt, createdAt
Project     id (uuid), name, description?, ownerId → User, createdAt, updatedAt
ProjectMember projectId + userId (PK compuesta), role: OWNER | ADMIN | MEMBER, createdAt
Task        id (uuid), projectId → Project, createdById → User,
            assigneeId? → User, title, description?,
            status: TODO | IN_PROGRESS | DONE | CANCELLED (default TODO),
            priority: LOW | MEDIUM | HIGH | URGENT (default MEDIUM),
            dueDate?, position (int, orden en el proyecto),
            createdAt, updatedAt
Índices: Task(projectId, status), Task(assigneeId), RefreshToken(userId), User(email)
```

Reglas:
- Al crear un proyecto, el owner entra automáticamente como `ProjectMember(OWNER)`.
- El owner puede invitar miembros (por email) y cambiar roles; admin gestiona tareas; member solo ve/edita sus tareas asignadas.
- Borrar proyecto → borrado en cascada de tareas y membresías (onDelete: Cascade).

---

## 7. Endpoints

| Método | Ruta | Auth | Rol requerido | Descripción |
|---|---|---|---|---|
| POST | `/api/auth/register` | — | — | Crear usuario |
| POST | `/api/auth/login` | — | — | Access + refresh token |
| POST | `/api/auth/refresh` | refresh | — | Rotar tokens |
| POST | `/api/auth/logout` | refresh | — | Revocar refresh token |
| GET | `/api/auth/me` | access | — | Perfil propio |
| PATCH | `/api/auth/me` | access | — | Actualizar nombre/password |
| GET | `/api/projects` | access | — | Proyectos donde soy miembro |
| POST | `/api/projects` | access | — | Crear proyecto |
| GET | `/api/projects/:id` | access | miembro | Detalle + membresías |
| PATCH | `/api/projects/:id` | access | OWNER/ADMIN | Renombrar/descripción |
| DELETE | `/api/projects/:id` | access | OWNER | Borrar proyecto |
| POST | `/api/projects/:id/members` | access | OWNER/ADMIN | Invitar por email |
| PATCH | `/api/projects/:id/members/:userId` | access | OWNER | Cambiar rol |
| DELETE | `/api/projects/:id/members/:userId` | access | OWNER | Quitar miembro |
| GET | `/api/projects/:id/tasks` | access | miembro | Lista con filtros (ver §7) |
| POST | `/api/projects/:id/tasks` | access | miembro | Crear tarea |
| GET | `/api/tasks/:id` | access | miembro del proyecto | Detalle |
| PATCH | `/api/tasks/:id` | access | miembro | Editar (validar assignee ∈ proyecto) |
| DELETE | `/api/tasks/:id` | access | OWNER/ADMIN o creador | Borrar |
| GET | `/health` | — | — | Health check |
| GET | `/api-docs` | — | — | Swagger UI |

Formato de respuesta consistente: `{ "data": ... }` en éxito; `{ "error": { "code", "message", "details?" } }` en fallo.

---

## 8. Detalles que marcan la diferencia

- **Spec-first via Zod**: los schemas se escriben primero, Swagger se genera de ellos, los tests los usan como fuente de verdad.
- **Passport.js para auth**: strategy pattern (LocalStrategy + JwtStrategy) en lugar de middleware JWT custom. Código más limpio, testeable, y extensible a OAuth.
- **Filtros en GET /tasks**: `status`, `priority`, `assigneeId`, `dueBefore`/`dueAfter`, `search` (título), `sortBy` (position, dueDate, createdAt), `page`/`pageSize` — todo validado con Zod.
- **Paginación** estable: `{ data, meta: { page, pageSize, total, totalPages } }`.
- **Refresh tokens en BD** (hash) con rotación y revocación → demuestra que sabes lo que haces.
- **Rate limiting**: `/api/auth/*` 10 req/min por IP; API general 100 req/min.
- **Error handler** centralizado: errores Zod → 400 con details; 404 si no existe; 403 si no hay permiso; 500 logueado con pino, sin filtrar stack.
- **Seed**: usuario demo + 2 proyectos + tareas variadas → el deploy se ve vivo al abrir la API.
- **Commits TDD**: git log muestra test rojo → test verde como evidencia del proceso.

---

## 9. Orden de implementación (4 días)

### Día 1 — Setup + esqueleto + schemas

**TDD aplica desde aquí** — los schemas son los primeros "tests" (contratos definidos antes de la implementación).

1. `npm init` + TypeScript strict + ESLint/Prettier + dotenv
2. `docker-compose.yml` con Postgres local (o instancia local si ya la tienes)
3. Prisma init + schema completo + primera migración + seed
4. `app.ts` con helmet/cors/express.json + `GET /health` + errorHandler + estructura de carpetas
5. **Schemas Zod**: crear `auth.schema.ts`, `project.schema.ts`, `task.schema.ts` con todos los contratos de entrada
6. **Swagger setup**: configurar `@asteasolutions/zod-to-openapi`, registrar schemas, generar `/api-docs`
7. Commit #1: `feat: project setup with Prisma schema and Zod contracts`

### Día 2 — Auth completa (TDD + Passport)

```
Para cada endpoint: test rojo → implementar → test verde → commit
```

1. Tests de auth escritos primero (register, login, refresh, logout, me)
2. **Passport strategies**:
   - `LocalStrategy` (`passport-local`): recibe email + password, busca usuario en Prisma, compara con bcrypt, retorna usuario o error
   - `JwtStrategy` (`passport-jwt`): extrae token del header `Authorization: Bearer <token>`, verifica firma, busca usuario, inyecta en `req.user`
3. `auth.service` (register, generateTokens, refresh, logout — lógica de negocio sin Passport) + controllers + routes
4. `config/passport.ts`: registro de ambas strategies + export de `passport` inicializado
5. `middlewares/authenticate.ts`: wrapper limpio de `passport.authenticate('jwt', ...)` con tipado de `req.user`
6. `auth.routes.ts`: POST `/login` usa `passport.authenticate('local')`, el resto usa el middleware `authenticate`
7. Refactorizar y verificar que todos los tests pasan
8. Commit #2: `feat: JWT auth with Passport strategies and refresh token rotation`

**Por qué Passport y no JWT manual:**
- `passport-local` maneja la búsqueda de usuario + comparación de password en un solo lugar (strategy)
- `passport-jwt` extrae y verifica el token automáticamente, no necesitas middleware custom de verificación
- El patrón de strategies es extensible: si mañana necesitas OAuth (Google, GitHub), agregas una strategy sin tocar el resto
- Es lo que la mayoría de backends Express usan en producción — el comprador que revise el código lo reconoce

### Día 3 — Proyectos + tareas + RBAC (TDD)

```
Para cada endpoint: test rojo → implementar → test verde → commit
```

1. Tests de projects escritos primero (CRUD + membresías + permisos)
2. Projects: CRUD + membresías + middleware `authorize`
3. Tests de tasks escritos primero (CRUD + filtros + paginación + permisos)
4. Tasks: CRUD + filtros + paginación + validación de assignee
5. Commit #3: `feat: projects and tasks with RBAC`

### Día 4 — Hardening + deploy + presentación

1. Tests de integración completos (flujos enteros: register → crear proyecto → crear tarea → filtrar)
2. Rate limiters + revisión de seguridad (helmet, CORS acotado)
3. **Deploy**: Render (web service + Postgres free) o Railway; variables de entorno en el panel
4. Verificar Swagger accesible en deploy (`/api-docs`)
5. README pulido: stack, features, enfoque (spec-first + TDD), endpoints, link al deploy, screenshots de Swagger
6. Video Loom 2-3 min: recorrido por el código + demo de la API en vivo
7. Commit #4: `docs: README and deployment`

---

## 10. Definición de "listo"

- [ ] `npm test` pasa (auth + projects + tasks) sin test roto
- [ ] `npm run build` compila sin errores ni `any`
- [ ] Swagger accesible en el deploy (`/api-docs`) con todos los endpoints
- [ ] Deploy en vivo respondiendo (botón de ejemplo en el README)
- [ ] README con stack, features, enfoque spec-first + TDD, endpoints y screenshot
- [ ] Repo público en GitHub con commits limpios (4+)
- [ ] Video Loom subido → link para el portafolio de Fiverr

---

## 11. No hacer

- Nada de `as any` / `@ts-ignore` (el repo lo va a ver un cliente)
- No subir `.env` jamás
- No mezclar JS y TS en el repo
- No copiar-pegar código sin entenderlo (te lo van a preguntar en una entrevista/orden)
- No avanzar al Proyecto 2 sin terminar este checklist
- No implementar sin test previo (si no hay test, no hay commit)

---

## 12. Siguiente paso

Aprobado el plan → **Día 1** (setup + schema + schemas Zod + Swagger). Se ejecuta en `~/dev/fiverr-freelancer/taskflow-api` para tener todo el proyecto junto.
