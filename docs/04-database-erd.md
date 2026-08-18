# Diagrama Entidad-Relación — TaskFlow API

## Diagrama Mermaid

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

    USERS ||--o{ REFRESH_TOKENS : "tiene"
    USERS ||--o{ PROJECTS : "propiedad"
    USERS ||--o{ PROJECT_MEMBERS : "membresía"
    PROJECTS ||--o{ PROJECT_MEMBERS : "tiene miembros"
    PROJECTS ||--o{ TASKS : "contiene"
    USERS ||--o{ TASKS : "crea"
    USERS |o--o{ TASKS : "asignado a"

    %% Enums
    %% Role: OWNER | ADMIN | MEMBER
    %% TaskStatus: TODO | IN_PROGRESS | DONE | CANCELLED
    %% Priority: LOW | MEDIUM | HIGH | URGENT
```

## Resumen de relaciones

| Relación | Tipo | Cardinalidad | onDelete |
|----------|------|--------------|----------|
| User → RefreshToken | Un usuario tiene muchos tokens | 1:N | Cascade |
| User → Project (owner) | Un usuario posee proyectos | 1:N | Cascade |
| User → ProjectMember | Un usuario tiene membresías | 1:N | Cascade |
| Project → ProjectMember | Un proyecto tiene miembros | 1:N | Cascade |
| Project → Task | Un proyecto contiene tareas | 1:N | Cascade |
| User → Task (creator) | Un usuario crea tareas | 1:N | Cascade |
| User → Task (assignee) | Un usuario puede ser asignado | 1:0..N | SetNull |

## Enums

### Role
- `OWNER` — Propietario del proyecto (control total)
- `ADMIN` — Administrador (gestiona miembros y tareas)
- `MEMBER` — Miembro regular (ve y edita tareas asignadas)

### TaskStatus
- `TODO` — Pendiente
- `IN_PROGRESS` — En progreso
- `DONE` — Completada
- `CANCELLED` — Cancelada

### Priority
- `LOW` — Baja
- `MEDIUM` — Media (default)
- `HIGH` — Alta
- `URGENT` — Urgente

## Notas de diseño

- **UUIDs** como PKs en todas las tablas (mejor para APIs distribuidas)
- **snake_case** en nombres de columnas (convención PostgreSQL)
- **Soft delete** en RefreshToken via `revoked_at` (no se elimina físicamente)
- **Hard delete** en cascada para relaciones padre-hijo
- **SetNull** en Task.assignee_id (si se elimina un usuario, la tarea queda sin asignar, no se elimina)
- **Índices compuestos** en Task(project_id, status) para queries frecuentes
