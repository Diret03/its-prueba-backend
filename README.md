# ITS — Backend: Gestión de Usuarios (Microservicios NestJS)

Solución a la **Prueba de Conocimientos (ITS)**. Sistema de gestión de
usuarios con arquitectura de microservicios, donde el **API Gateway solo
emite/recibe mensajes Kafka** y un **Microservicio de Usuarios** concentra
la lógica de negocio con **DDD + CQRS + Domain Events** y persiste en
**PostgreSQL** mediante **TypeORM (Repository Pattern)**.

## Arquitectura

```
┌──────────────┐   Kafka Events    ┌────────────────────┐   TypeORM   ┌──────────────┐
│ API Gateway  │ ───────────────▶  │  Users Microservice│ ─────────▶  │ PostgreSQL   │
│  (REST)      │                   │  DDD · CQRS        │  Repository │  tabla users │
│ POST/GET/PUT │ ◀───────────────  │  Domain Events     │   Pattern   │  (ACID,      │
│ DELETE /users│   send/reply      │  Command/Query Bus │             │  índice,     │
└──────────────┘                   └────────────────────┘             │  audit)      │
                                                                       └──────────────┘
```

- **Escrituras** (`POST`/`PUT`/`DELETE`): el gateway hace `emit()` (evento
  fire-and-forget) y responde **`202 Accepted`** → cumple "el gateway solo
  envía eventos". Consecuencia: **consistencia eventual** (la lectura puede
  tardar ~1s en reflejar el cambio).
- **Lecturas** (`GET`): el gateway hace `send()` (request/reply sobre Kafka)
  y el microservicio responde vía `@MessagePattern`.
- **CQRS**: `CommandBus` (Create/Update/Delete) y `QueryBus` (GetUsers/GetUser).
- **DDD**: agregado `UserAggregate`, value object `Email`, Domain Events
  (`UserCreated/Updated/Deleted`) con `EventsHandler` para efectos secundarios.
- **Persistencia**: única tabla `users` (según la nota del PDF) con email
  único + índice, audit fields (`createdAt`/`updatedAt`) y transacciones ACID.

> Nota: por la indicación del PDF ("para el motor de bases de datos solo
> tomar en cuenta la tabla de usuario") el Event Sourcing se implementa a
> nivel de patrón en código (Domain Events sobre el agregado) sin tablas
> `domain_events` / `user_projections`.

## Estructura

```
apps/
  api-gateway/      REST → Kafka (emit escrituras / send lecturas)
  users-service/    Kafka consumer → CQRS → dominio → repositorio
    users/domain            UserAggregate, Email VO, Domain Events
    users/application        commands / queries / event handlers
    users/infrastructure     entidad TypeORM + repositorio (tabla users)
libs/contracts/     patrones Kafka e interfaces compartidas
docker-compose.yml  PostgreSQL + Kafka + Zookeeper
```

## Requisitos

- Node.js 20+ y npm
- Docker + Docker Compose

## Puesta en marcha

```bash
# 1. Variables de entorno
cp .env.example .env        # (Windows PowerShell: copy .env.example .env)

# 2. Infraestructura (PostgreSQL en :5433, Kafka en :9092)
docker compose up -d

# 3. Dependencias
npm install

# 4. Compilar
npm run build               # nest build (api-gateway y users-service)

# 5. Ejecutar (dos terminales)
npm run start:users         # microservicio de usuarios (consumer Kafka)
npm run start:gateway       # API Gateway REST en http://localhost:3000
```

> El puerto de PostgreSQL es **5433** para no chocar con una instalación
> nativa de PostgreSQL en 5432. Ajustable en `.env` (`DB_PORT`).

## API REST (gateway, `http://localhost:3000`)

| Método | Ruta         | Cuerpo                                   | Respuesta            |
|--------|--------------|------------------------------------------|----------------------|
| POST   | `/users`     | `{ firstName, lastName, email }`         | `202 Accepted`       |
| GET    | `/users`     | —                                        | `200` lista de users |
| GET    | `/users/:id` | —                                        | `200` user o `null`  |
| PUT    | `/users/:id` | `{ firstName?, lastName?, email?, isActive? }` | `202 Accepted` |
| DELETE | `/users/:id` | —                                        | `202 Accepted`       |

### Ejemplos `curl`

```bash
# Crear (202 — consistencia eventual)
curl -X POST http://localhost:3000/users \
  -H 'Content-Type: application/json' \
  -d '{"firstName":"Diego","lastName":"Recalde","email":"diego@example.com"}'

# Listar
curl http://localhost:3000/users

# Obtener por id
curl http://localhost:3000/users/<id>

# Actualizar
curl -X PUT http://localhost:3000/users/<id> \
  -H 'Content-Type: application/json' \
  -d '{"lastName":"Editado","isActive":false}'

# Eliminar
curl -X DELETE http://localhost:3000/users/<id>
```

Validaciones: email inválido o campos vacíos → **400**. Email duplicado →
rechazado por el dominio (`ConflictException`, visible en el log del
microservicio; el gateway ya respondió `202` por ser asíncrono).

## Verificación realizada

CRUD completo probado end-to-end (crear, listar, detalle, actualizar,
eliminar), validación `400`, e idempotencia de email duplicado. Los Domain
Events (`UserCreated/Updated/Deleted`) se registran en el log del
microservicio.
