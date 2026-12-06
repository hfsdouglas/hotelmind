# Sistema de Gestão Hoteleira

Sistema de gestão hoteleira construído como um monorepo com arquitetura de serviços.

## Visão Geral

Este projeto tem como objetivo centralizar e simplificar as operações de um hotel, oferecendo uma API robusta e uma interface web moderna para gerenciar reservas, hóspedes, quartos e demais processos do dia a dia hoteleiro.

## Arquitetura

Monorepo pnpm com um serviço por pacote. Cada back-end tem o próprio banco
PostgreSQL, e um serviço nunca lê o banco do outro.

```text
packages/
  .contracts/   # Interfaces e tipos TypeScript compartilhados
  ui/           # Design system: componentes compartilhados e Storybook
  web/          # Front-end da operação do hotel
  web_api/      # Back-end da operação do hotel (Fastify)
  admin/        # Front-end da administração da plataforma
  admin_api/    # Back-end da administração da plataforma (Fastify)
  infra/        # RabbitMQ e nginx (docker compose)
```

```text
                 ┌─────────────────┐     ┌─────────────────┐
                 │       web       │     │      admin      │
                 │  (porta 5173)   │     │  (porta 5174)   │
                 └────────┬────────┘     └────────┬────────┘
                          │                       │
┌──────────────┐ ┌────────▼────────┐     ┌────────▼────────┐ ┌──────────────┐
│  PostgreSQL  │ │     web_api     │     │    admin_api    │ │  PostgreSQL  │
│ (porta 5432) ◀─┤  (porta 3000)   │     │  (porta 3001)   ├─▶ (porta 5433) │
└──────────────┘ └────────┬────────┘     └────────┬────────┘ └──────────────┘
                          │                       │
                          └───────────┬───────────┘
                                      │
                             ┌────────▼────────┐
                             │    RabbitMQ     │
                             │     (porta      │
                             │   5672/15672)   │
                             └─────────────────┘
```

O `web` também consulta a `admin_api` para obter as rotas de navegação do hotel.

### Back-ends

`web_api` e `admin_api` seguem Clean Architecture e SOLID: entidades, casos de
uso e interfaces de repositório ficam em `src/core/`, sem depender de Fastify ou
Prisma. Todo dado de negócio é isolado por hotel (multi-tenancy).

### Mensageria

A comunicação assíncrona entre os back-ends usa RabbitMQ. O código fica em
`src/broker/`, com funções simples, fora das convenções acima.

## Tecnologias

- **Linguagem:** TypeScript
- **Back-end:** Node.js, Fastify, Prisma, PostgreSQL, Zod, RabbitMQ
- **Front-end:** React, Vite, Tailwind CSS
- **Gerenciador de pacotes:** pnpm (workspaces)
- **Linting e formatação:** Biome

## Pré-requisitos

- Node.js 22+
- pnpm
- Docker

## Instalação

```bash
git clone git@github.com:hfsdouglas/hotelmind.git
cd hotelmind
pnpm install
```

## Ambiente de desenvolvimento

### Primeira execução

1. Crie os arquivos de ambiente:

   ```bash
   cp packages/infra/.env.example packages/infra/.env
   cp packages/web_api/.env.example packages/web_api/.env
   cp packages/admin_api/.env.example packages/admin_api/.env
   ```

2. Ajuste os valores:
   - `BROKER_URL`, nas duas APIs, com o usuário e a senha definidos em
     `packages/infra/.env`;
   - `JWT_SECRET` e `COOKIE_SECRET` em cada API (o `JWT_SECRET` deve ser o mesmo
     nas duas).

3. Suba os containers:

   ```bash
   cd scripts
   sh dev-start.sh
   cd ..
   ```

4. Prepare os bancos:

   ```bash
   pnpm --filter web_api db:generate
   pnpm --filter web_api db:migrate
   pnpm --filter admin_api db:generate
   pnpm --filter admin_api db:migrate
   pnpm --filter admin_api db:seed
   pnpm --filter web_api db:seed
   ```

   > **Atenção:** o seed da `web_api` apaga os dados do banco antes de inserir os
   > de desenvolvimento.

### Subindo os servidores

O `scripts/dev-start.sh` sobe o RabbitMQ e os dois bancos e depois os
servidores, cada um em uma aba:

```bash
sh scripts/dev-start.sh
```

## Licença

Todos os direitos reservados.
