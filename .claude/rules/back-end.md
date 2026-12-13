---
paths:
  - "packages/web_api/**"
  - "packages/admin_api/**"
  - "packages/invoicy_api/**"
---

# Back-end Standards (Fastify services)

Shared rules for every API-type package. Add the new package's glob to `paths`
above when creating another service. Package-specific facts live in each
package's `CLAUDE.md`. Paths below are relative to the package's `src/`.

## Stack

Fastify (+ cookie, cors, jwt, rate-limit, swagger) · `fastify-type-provider-zod`
· Zod · Prisma + `@prisma/adapter-pg` (PostgreSQL) · RabbitMQ (`amqplib`) · tsx.

## Architecture

Clean Architecture + SOLID:

- **Dependencies point inward**: entities and use cases never import Fastify,
  Prisma, pg or any I/O library.
- **Dependency inversion**: use cases depend on repository interfaces in
  `core/repositories/`, never on concrete implementations.
- **Framework independence**: business rules must not depend on Fastify or a
  database to run.

## Structure

```text
src/
├── broker/              # RabbitMQ: connection, channels, messages, consumers
├── core/
│   ├── entities/        # Domain entities + invariants
│   ├── errors/          # Domain/application error classes
│   ├── repositories/<domain>/
│   │   ├── <domain>.repository.ts   # Interface contract
│   │   └── implementation/          # Prisma implementation
│   ├── services/        # Domain services
│   ├── usecases/<domain>/   # One use case per file
│   └── utils/
├── config/              # Env loading and validation
├── db/                  # Seeds and bootstrap
├── http/<api>/          # External API fetches + mapping (one file per endpoint)
├── lib/                 # External wrappers (prisma singleton, <api>.ts providers)
├── plugins/             # Fastify plugins (one file each)
├── prisma/              # schema.prisma + migrations
├── routes/<domain>/     # Route plugins
├── schemas/<domain>/    # Zod request/response schemas
├── types/               # Shared TS types (FastifyTypedInstance)
└── server.ts            # Entry point
```

## Layers

- **Entities**: validate invariants on instantiation and throw errors from
  `core/errors/`.
- **Errors**: explicit classes (`ResourceNotFoundError`, `ConflictError`).
  Never `throw new Error('...')` generically.
- **Repositories**: each domain has the interface and a Prisma
  implementation. `core/repositories/index.ts` re-exports implementations
  under standard aliases.
- **Use cases**: one per file, a single public `execute`, dependencies injected
  through the constructor, zero HTTP/framework concepts.

## External APIs

Every call to a third-party API goes through three layers, so swapping the
provider changes only the outer ones (never entities, use cases or routes):

| Layer | Where | Responsibility |
|---|---|---|
| Provider | `lib/<api>.ts` (one per external API) | Transport only: base URL, timeout, retry/backoff, headers. Exports the provider class, a default instance and one error class (`<Api>Error`) with the failure kind (`status`, `timeout`, `network`). No endpoint knowledge, no domain types. |
| Fetch | `http/<api>/<fetch_resource>.ts` (one per endpoint) + `http/<api>/<api>_<resource>_types.ts` | Calls one endpoint through the provider, maps the response to a domain type and translates errors into domain errors from `core/errors/` (e.g. 404 → `null`, 5xx/timeout → `<Resource>ServiceUnavailableError`). Receives the provider as an optional parameter (default instance). |
| Implementation | `core/repositories/<domain>/implementation/<api>_<resource>_repository.ts` (one per entity) | Implements the domain repository interface on top of the fetch, plus any fallback (e.g. saved data through a domain service). Never calls `fetch` or the provider directly. |

- **Each entity owns its implementation**: the repository interface
  (`<domain>/<resource>.repository.ts`) defines standard methods (`lookup`,
  `find_*`), and use cases depend only on it. The API-specific
  implementation lives in that entity's `implementation/` folder, never shared
  across domains.
- **Swapping the external API**: add a new provider and fetch, write a new
  implementation of the same interface and change its alias in
  `core/repositories/index.ts`. Use cases and routes stay untouched.
- **Composition**: routes build the implementation from `core/repositories`
  aliases (with its fallback service when there is one); plugins never do.

Reference: CEP lookup — `lib/brasil_api.ts` → `http/brasil_api/fetch_cep.ts`
→ `core/repositories/hospede_enderecos/implementation/brasil_api_cep_lookup_repository.ts`
(interface `cep_lookup.repository.ts`, alias `CepLookupRepository`, fallback
`core/services/cep_fallback_service.ts`).

## Fastify

- **Plugins**: one file per plugin (`jwt_plugin.ts`, `cors_plugin.ts`). They
  handle framework integration only and never instantiate domain objects, use
  cases or repositories. `fastify-routes.ts` only registers route plugins.
- **Routes stay thin**: validate with Zod, call the use case, format the reply.
- **Composition root**: each route plugin instantiates its repositories and use
  cases at the top of the route function.
- **Types**: route functions receive `app: FastifyTypedInstance` from
  `@/types`, never raw `FastifyInstance`.
- **Exports**: named function exports (`export async function users_routes`).
- **Auth**: `app.authenticate` as `onRequest` on protected routes (single
  source of truth for JWT validation).

```ts
export async function users_routes(app: FastifyTypedInstance) {
  const user_repository = new PostgresUserRepository(prisma)
  const create_user_use_case = new CreateUserUseCase(user_repository)

  app.post('/users', {
    onRequest: [app.authenticate],
    schema: create_user_schema,
  }, async (request, reply) => {
    const result = await create_user_use_case.execute(request.body)
    return reply.status(201).send(result)
  })
}
```

## Database (Prisma & PostgreSQL)

- Prisma only; raw SQL only when Prisma cannot express the query.
- Fields: Portuguese (pt-BR) `snake_case`. Models: PascalCase mapped with
  `@@map("tabela_em_portugues")`.
- Primary keys: UUID strings (`@default(uuid())`). A record replicated from
  another service keeps the producer's id and has no default.
- Every model has `created_at DateTime @default(now())` and
  `updated_at DateTime @updatedAt`.
- `@@index` on every foreign key and search column.
- **Deletion**: deleting a resource with active dependents returns **HTTP 409**
  with an explanation. Never delete silently.

## Messaging (RabbitMQ)

Services talk to each other asynchronously through the shared broker
(`packages/infra`). A service never reads another service's database: it
publishes a message and the interested service consumes it.

`broker/` doesn't follow the Clean Architecture/SOLID conventions of the rest
of the service: use plain functions, with no publisher interfaces, classes,
dependency injection or mandatory use cases.

```text
src/broker/
├── broker.ts                  # Single connection (BROKER_URL)
├── subscriber.ts              # Starts the consumers (consuming services)
├── channels/<domain>/
│   └── <domain>_channel.ts    # Domain channel, queue names and assertions
├── messages/<domain>/
│   └── <event>.ts             # Publishes one message (producer side)
└── consumers/<domain>/
    └── <event>.ts             # Consumes one message (consumer side)
```

`<domain>` is the singular domain noun (`hotel`) and `<event>` is the domain
plus a past-tense fact: `messages/hotel/hotel_created.ts`. Each service only
has the files it uses: `messages/` where it publishes, `consumers/` where it
consumes, `channels/` on both sides.

| Item | Pattern | Example |
|---|---|---|
| Queue | `<domain>.<action>` | `hotel.created` |
| Channel | `<domain>_channel` | `hotel_channel` |
| Publish function | `publish_<event>` in `broker/messages/<domain>/<event>.ts` | `publish_hotel_created` |
| Consume function | `consume_<event>` in `broker/consumers/<domain>/<event>.ts` | `consume_hotel_created` |

### Contract

Message payloads **reuse the types already in `packages/.contracts/src/*`**,
imported from `@hotelmind/contracts` by producer and consumer. Don't create
message-specific types, files or folders there: `hotel.created` carries
`Hotel` (data and address). When only part of a type is needed, derive it with
`Pick`/`Omit`. Only when no existing type describes the data, add it to the
contract file of its domain, first, so it can be reused too.

### Responsibilities

- **Connection**: only `broker.ts` calls `amqp.connect`.
- **Channels**: one per domain, asserting every queue of that domain as
  `durable`. Producer and consumer declare a queue with identical options,
  otherwise RabbitMQ closes the channel (`PRECONDITION_FAILED`). Publishing
  services use a confirm channel (`createConfirmChannel`).
- **Messages**: build the contract payload, publish it as `persistent` and wait
  for the broker confirmation. Call them only after the data is saved, from the
  route; use cases don't import `broker/`.
- **Consumers**: parse the JSON, validate it with Zod (`schemas/<domain>/`),
  save through the repository (or a use case, when there are business rules)
  and `ack`. `broker/subscriber.ts`, imported by `server.ts` after `dotenv`,
  starts them.

### Delivery rules

- **Idempotency**: a message may arrive more than once. Consuming it again must
  not duplicate or corrupt data (for example, skip an id
  that already exists).
- **Failures**: never `nack` with requeue in a loop. An invalid or failed
  message is rejected without requeue and goes to the queue's dead-letter queue
  (`<queue>.dead`), asserted by the same channel file.
- **Multi-tenancy**: every message about hotel data carries the hotel id
  (`hotel_id`, or `id` when the payload is the hotel itself), and the consumer
  scopes its queries by it. The id is set by the producer from trusted
  data, never copied from a client body or query string.
- **Sensitive data**: no passwords, hashes or tokens in payloads.

### Example

```ts
// broker/channels/hotel/hotel_channel.ts
export const hotel_queues = { created: 'hotel.created' } as const

export const hotel_channel = await broker.createConfirmChannel()

await hotel_channel.assertQueue(`${hotel_queues.created}.dead`, {
  durable: true,
})
await hotel_channel.assertQueue(hotel_queues.created, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${hotel_queues.created}.dead`,
})
```

```ts
// broker/messages/hotel/hotel_created.ts (producer)
export async function publish_hotel_created(hotel: Hotel) {
  const content = Buffer.from(JSON.stringify(hotel))

  hotel_channel.sendToQueue(hotel_queues.created, content, {
    contentType: 'application/json',
    persistent: true,
  })
  await hotel_channel.waitForConfirms()
}
```

```ts
// broker/consumers/hotel/hotel_created.ts (consumer)
export async function consume_hotel_created() {
  const hotel_repository = new HotelRepository(db)

  await hotel_channel.consume(hotel_queues.created, async delivery => {
    if (!delivery) return

    try {
      const payload = JSON.parse(delivery.content.toString())
      const data = hotel_created_schema.parse(payload)

      if (!(await hotel_repository.findById(data.id))) {
        await hotel_repository.create(Hotel.create(data))
      }

      hotel_channel.ack(delivery)
    } catch (error) {
      console.error(error)
      hotel_channel.nack(delivery, false, false)
    }
  })
}
```

## Pagination

List endpoints follow the root pagination contract. Repository types
(`PaginationInput`, `PaginationMeta`, `PaginatedResult`) live in
`core/repositories/pagination.ts`.

## Schemas

Zod only, in `schemas/<domain>/`, one file per domain operation
(`create_user_schema.ts`). Export both the schema and its inferred type.

## Verification

From the changed API package, run `pnpm exec tsc -p tsconfig.json --noEmit`, Biome on
the changed files and `pnpm build`.
