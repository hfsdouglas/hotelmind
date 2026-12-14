# Invoicy API Package

Invoicing back-end of HotelMind. Shared back-end rules (architecture,
structure, Fastify, database, pagination, schemas, verification):
`.claude/rules/back-end.md`.

## Overview

Initial skeleton: only `GET /health`. No domains, models or consumers yet.

## Fiscal documentation (NF-e / NFC-e)

Before any NF-e or NFC-e task (XML layout, validation rules, rejections, taxes,
events, web services, contingency, DANFE, QR Code), read the index
`docs/nfe-nfce/indice-nfe-nfce.md` and open only the PDF pages it points to.

## Package-specific

- **Port**: `PORT` env var, `3002` in `.env.example` (`web_api` uses `3000`,
  `admin_api` `3001`).
- **Database**: its own PostgreSQL: database `invoicy` on host port `5434`
  (`docker-compose.yml`), with its own schema and migrations in `src/prisma/`.
  Prisma Studio uses port `5557`.
- **Prisma client**: generated into `node_modules/invoicy-prisma-client` (run
  `pnpm db:generate` after installing). Import `invoicy-prisma-client`, never
  from `@prisma/client`.
- **Auth**: JWT is registered for the hotel `token` cookie, but no route is
  protected yet.
- **Broker**: `broker/broker.ts` is not imported yet; the first consumer adds
  `broker/subscriber.ts` and imports it from `server.ts`.
- **Shared code** is duplicated from the other APIs on purpose.

## Entities

Rules:

- **No external types**, so the entity gains no dependency: don't import types
  from `@hotelmind/contracts`, libraries or other folders. Declare them in the entity file.
- Export those types, so the repository interfaces reuse them.
- Props live in a local `<Entity>Props` interface, received by the constructor
  as `private props`, and are read through getters.
- **No getters for secrets** (certificate, password, token).

Example (`core/entities/emitente.ts`, shortened):

```ts
export type CrtType = 1 | 2 | 3 | 4;

export type UFType = "PR" | "SC" | "SP"; // ...demais siglas

interface EmitenteProps {
  id: string;
  cnpj: string;
  crt: CrtType;
  estado: UFType;
  csc_token: string | null; // segredo: sem getter
}

export class Emitente {
  constructor(private props: EmitenteProps) {}

  get id() {
    return this.props.id;
  }

  get cnpj() {
    return this.props.cnpj;
  }

  get crt() {
    return this.props.crt;
  }

  get estado() {
    return this.props.estado;
  }
}
```

## Repositories

Rules (the interface file, `core/repositories/<domain>/<domain>.repository.ts`):

- At most two data interfaces, both exportable: `<Entity>Request` (input) and
  `<Entity>Response` (output), with their fields written inside them.
- Variations are derived from those two in the signature (`Omit`, `Record` and
  the like), as `update` does. Don't create a new type for them.
- **No external types**: import only the types exported by the entity
  (`CrtType`, `UFType`).
- Secrets exist only in the request. The response never has them, so the
  implementation omits them from every query.

Example (`core/repositories/emitente/emitente.repository.ts`, shortened):

```ts
import type { CrtType } from "@/core/entities/emitente";

export interface EmitenteRequest {
  emitente_id: string;
  cnpj: string;
  crt: CrtType;
  telefone?: string | null;
  csc_token?: string | null; // segredo: só na entrada
}

export interface EmitenteResponse {
  id: string;
  emitente_id: string;
  cnpj: string;
  crt: CrtType;
  telefone: string | null;
}

export interface EmitenteRepository {
  find_by_emitente_id(emitente_id: string): Promise<EmitenteResponse | null>;
  create(data: EmitenteRequest): Promise<EmitenteResponse>;
  update(
    emitente_id: string,
    data: Omit<EmitenteRequest, "emitente_id">,
  ): Promise<EmitenteResponse>;
  delete(emitente_id: string): Promise<void>;
}
```

## Repository implementations

Rules (`core/repositories/<domain>/implementation/postgres_<domain>_repository.ts`):

- The module holds only the class `Postgres<Entity>Repository implements
<Entity>Repository`: no loose functions or constants.
- `db: DB` is injected through the constructor.
- Method parameters and returns use `<Entity>Request` and `<Entity>Response`.
- The query result is named `response`.
- Every query that returns a record omits the secrets with `omit`.
- Export it in `core/repositories/index.ts` as `<Entity>Repository`.

Example (`postgres_emitente_repository.ts`, shortened):

```ts
import type {
  EmitenteRepository,
  EmitenteRequest,
  EmitenteResponse,
} from "@/core/repositories/emitente/emitente.repository";
import type { DB } from "@/lib/prisma";

export class PostgresEmitenteRepository implements EmitenteRepository {
  constructor(private readonly db: DB) {}

  async find_by_emitente_id(emitente_id: string) {
    const response = await this.db.emitente.findUnique({
      where: { emitente_id },
      omit: { certificado: true, certificado_password: true, csc_token: true },
    });
    return response as EmitenteResponse | null;
  }

  async create(data: EmitenteRequest) {
    const response = await this.db.emitente.create({
      data,
      omit: { certificado: true, certificado_password: true, csc_token: true },
    });
    return response as EmitenteResponse;
  }

  async delete(emitente_id: string) {
    await this.db.emitente.delete({ where: { emitente_id } });
  }
}
```

## Repositories index

`core/repositories/index.ts` exports each implementation under the name of its
interface, one line per class. Routes import from there, so changing the
implementation changes only this file. Use cases import the interface from
`<domain>.repository.ts`, never from the index.

```ts
// core/repositories/index.ts
export { PostgresEmitenteRepository as EmitenteRepository } from "./emitente/implementation/postgres_emitente_repository";

// routes/emitente/create_emitente_route.ts
import { EmitenteRepository } from "@/core/repositories";

const emitente_repository = new EmitenteRepository(db);
```

## Pagination

`core/repositories/pagination.ts` holds the types of the root pagination
contract: `PaginationInput`, `PaginationMeta` and `PaginatedResult<T>`. Don't
redeclare them per domain.

- Defaults (`pagina` 1, `limite` 50), the `limite` maximum of 250 and the
  allowed `ordenar_por` values are validated by the Zod schema.
- `ultima_pagina` is at least 1.
- `id` is the last sort key, so pages stay stable.
- `findMany` and `count` use the same `where`, and `findMany` omits the secrets.

Example (no domain has a list yet):

```ts
// emitente.repository.ts
list(input: PaginationInput): Promise<PaginatedResult<EmitenteResponse>>

// postgres_emitente_repository.ts
async list(input: PaginationInput) {
  const {
    pagina,
    limite,
    busca,
    ordenar_por = 'razao_social',
    direcao = 'asc',
  } = input

  const where: Prisma.EmitenteWhereInput = busca
    ? { razao_social: { contains: busca, mode: 'insensitive' } }
    : {}

  const [response, total] = await Promise.all([
    this.db.emitente.findMany({
      where,
      orderBy: [{ [ordenar_por]: direcao }, { id: 'asc' }],
      skip: (pagina - 1) * limite,
      take: limite,
      omit: { certificado: true, certificado_password: true, csc_token: true },
    }),
    this.db.emitente.count({ where }),
  ])

  return {
    data: response as EmitenteResponse[],
    meta: {
      pagina,
      limite,
      total,
      ultima_pagina: Math.max(1, Math.ceil(total / limite)),
    },
  }
}
```

## Errors

Rules (`core/errors/<entity>_errors.ts`):

- One file per entity, which may hold several errors.
- Each error is its own exported class that `extends Error`. Never throw
  `new Error('...')`.
- Each class sets what it needs: the message in `super` (pt-BR) and
  `this.name` (the class name), always; constructor parameters when the message
  or the caller needs data.
- Errors know nothing about HTTP: the route picks the status with `instanceof`
  and rethrows what it doesn't handle.

Example (`core/errors/emitente_errors.ts`; only `EmitenteConflictError` exists
today, the others show the variations):

```ts
export class EmitenteConflictError extends Error {
  constructor() {
    super("Já existe um emitente cadastrado.");
    this.name = "EmitenteConflictError";
  }
}

// mensagem informada por quem lança
export class EmitenteValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmitenteValidationError";
  }
}

// dado extra, legível por quem captura
export class EmitenteHasNotasError extends Error {
  constructor(readonly quantidade: number) {
    super(`Emitente com ${quantidade} nota(s); não pode ser excluído.`);
    this.name = "EmitenteHasNotasError";
  }
}
```

In the route:

```ts
try {
  const emitente = await create_emitente_use_case.execute(request.body);

  return reply.status(201).send(emitente);
} catch (error) {
  if (error instanceof EmitenteConflictError)
    return reply.status(409).send({ message: error.message });
  throw error;
}
```

## Services

Rules (`core/services/<name>_service.ts`):

- A service wraps an external provider (`lib/`), so use cases and routes never
  import it and it can be swapped without touching them.
- The file declares the `<Name>Provider` interface, the `default_provider`
  constant and the `<Name>Service` class.
- The provider is received by the constructor, with `default_provider` as
  default. To swap it, change only that constant.
- Public methods have a comment saying what they return and when they throw.

Example (`core/services/crypto_service.ts`, shortened):

```ts
import { decrypt, encrypt } from "@/lib/crypto";

export interface CryptoProvider {
  encrypt(value: string): string;
  decrypt(value: string): string;
}

const default_provider: CryptoProvider = { encrypt, decrypt };

export class CryptoService {
  constructor(private readonly provider: CryptoProvider = default_provider) {}

  encrypt_if_present(value: string | null | undefined): string | null {
    if (!value) {
      return null;
    }

    return this.provider.encrypt(value);
  }
}
```

## Use cases

Rules (`core/usecases/<domain>/<action>_<entity>.usecase.ts`):

- One class per file, `<Action><Entity>UseCase`, with a single public
  `execute`.
- Repositories and services come through the constructor. No HTTP or framework
  concepts.
- The `execute` parameter for request data is named `body`.
- **Guided code**: name intermediate steps with constants and use `if` blocks
  instead of doing everything inline. Inline only what is small and obvious.
- Comments (pt-BR) only where they are needed.

Example (`core/usecases/emitente/create_emitente.usecase.ts`, shortened):

```ts
export class CreateEmitenteUseCase {
  constructor(
    private readonly emitente_repository: EmitenteRepository,
    private readonly crypto_service: CryptoService,
  ) {}

  async execute(body: EmitenteRequest) {
    const emitente_existente =
      await this.emitente_repository.find_by_emitente_id(body.emitente_id);

    if (emitente_existente) {
      throw new EmitenteConflictError();
    }

    // Os segredos são criptografados antes de serem salvos.
    const csc_token = this.crypto_service.encrypt_if_present(body.csc_token);

    const emitente_data: EmitenteRequest = {
      ...body,
      csc_token,
    };

    const emitente = await this.emitente_repository.create(emitente_data);

    return emitente;
  }
}
```
