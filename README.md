# ITS — Backend: Gestión de Usuarios (Microservicios NestJS)

Sistema de gestión de usuarios con arquitectura de microservicios, donde el **API Gateway solo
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

## Ejecución

```bash
# 1. Variables de entorno
cp .env.example .env       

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


## Rama `feature/cqrs-event-sourcing` (CQRS físico + Event Sourcing)

`main` implementa **CQRS lógico** (buses separados, una sola tabla `users`)
respetando la restricción del PDF. Esta rama es la **variante completa**
que materializa el diagrama original de 3 tablas.

### Diferencias

- **Event Sourcing:** la fuente de verdad es el event store `domain_events`
  (append-only, versionado con UNIQUE `(aggregateId, version)` para
  concurrencia optimista). El agregado se reconstruye reproduciendo su
  stream (`UserAggregate.fromHistory`).
- **CQRS físico:** dos bases PostgreSQL **separadas**:
  - **WRITE DB** (`postgres-write` :5433): `domain_events` (fuente de
    verdad) + `users` (snapshot de estado actual; da unicidad de email).
  - **READ DB** (`postgres-read` :5434): `user_projections` (modelo de
    lectura denormalizado).
- **Proyector:** un `EventsHandler` consume los Domain Events tras
  `aggregate.commit()` y mantiene el modelo de lectura → **consistencia
  eventual write→read** (intencional en CQRS físico).
- Las queries (`GET`) leen de la READ DB; los comandos escriben en la
  WRITE DB. El borrado elimina snapshot y proyección pero **conserva el
  stream de eventos** (auditoría / reconstrucción).

### Ejecución

```bash
git checkout feature/cqrs-event-sourcing
cp .env.example .env
docker compose up -d            # postgres-write :5433, postgres-read :5434, kafka
npm install && npm run build
npm run start:users             # microservicio (2 conexiones TypeORM)
npm run start:gateway
```

### Inspeccionar la separación

```bash
# Event store + snapshot (WRITE DB)
docker exec its-postgres-write psql -U postgres -d users_write \
  -c 'select "aggregateId",version,"eventType" from domain_events order by 1,2;'
docker exec its-postgres-write psql -U postgres -d users_write \
  -c 'select id,email,"isActive" from users;'

# Modelo de lectura (READ DB) — no contiene domain_events
docker exec its-postgres-read psql -U postgres -d users_read \
  -c 'select id,email,"isActive",version from user_projections;'
```

Tras `POST/PUT/DELETE` sobre un usuario, `domain_events` acumula
`UserCreated(v1) → UserUpdated(v2) → UserDeleted(v3)`; el snapshot y la
proyección reflejan el estado actual y el `GET` (READ DB) va ~1 s por
detrás (consistencia eventual).

## Rama `feature/sync-request-reply` (escrituras síncronas request/reply)

Variante construida sobre `feature/cqrs-event-sourcing`. Cambia el modelo
de comunicación del gateway para poder **devolver respuestas y errores al
cliente**.

### Diferencias

- **Todo es request/reply:** el gateway hace `send()` (no `emit()`) en los
  5 endpoints y el microservicio expone `@MessagePattern` para todo.
- **Escrituras síncronas:** `POST` → `201` con el usuario creado, `PUT` →
  `200` con el usuario actualizado, `DELETE` → `200` `{ id }`. Ya no hay
  `202`.
- **Errores propagados:** los `HttpException` del dominio/aplicación
  (`ConflictException`, `NotFoundException`) se traducen en el controlador
  del microservicio a `RpcException({ statusCode, message })`; el gateway
  los reconstruye como código HTTP real:
  - email duplicado → **409** con el mensaje original;
  - usuario inexistente → **404**;
  - email inválido → **400** (ValidationPipe del gateway).
- El recurso devuelto se lee del **snapshot `users`** tras guardar
  (timestamps reales), sin esperar a la proyección.

### Qué NO cambia

Event Sourcing y el proyector son idénticos: `domain_events` sigue siendo
append-only (`v1→v2→v3`) y el modelo de lectura (`GET`) sigue siendo
**eventualmente consistente**. Lo único síncrono ahora es la
**confirmación de escritura**.

### Trade-off

Se sacrifica el principio "el gateway solo emite eventos" (acoplamiento
temporal gateway↔microservicio) a cambio de **feedback de errores
inmediato** al usuario. Decisión consciente y documentada.
