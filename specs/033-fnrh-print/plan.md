# Implementation Plan: Impressão das Fichas FNRH pelo Modal de Check-in

**Branch**: `033-fnrh-print` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/033-fnrh-print/spec.md`

## Summary

No modal "Confirmar check-in" do calendário (`web`), um botão somente-ícone (`Printer`, lucide) "Imprimir fichas FNRH" abre em nova aba a nova rota autenticada `/reservas/:id/fnrh/impressao`. Essa página, montada num layout sem chrome (`ImpressaoLayout`), busca a reserva (`GET /reservas/:id`, query key `['reserva', id]`) e a configuração do hotel (`GET /hoteis/configuracao`), pré-carrega o logotipo de fundo claro (`tema.logo_principal`, com fallback para nome fantasia/nome do hotel), monta um view model plano e puro por hóspede e renderiza uma ficha por folha A4 no modelo oficial da FNRH: caixas de campos com rótulos bilíngues PT - EN, listas de opções estilo rádio (documento, gênero, transporte, motivo), linha de assinatura e as caixas "PARA USO DO MEIO DE HOSPEDAGEM", sem tabelas e com altura de impressão fixa para caber numa única folha. Quando tudo está resolvido chama `window.print()` uma única vez (pré-visualização nativa com "Salvar como PDF" e "Imprimir"; nenhum PDF é gerado). O texto "O preenchimento é opcional." sai do modal. API e contratos não mudam; a API ganha testes de caracterização de `GET /reservas/:id` (campos da ficha, 404 de outro hotel, 401).

## Technical Context

**Language/Version**: TypeScript (strict), React 18 + Vite (web), Node (api)

**Primary Dependencies**: web: Tailwind 3.4 (variantes `print:`, utilitários `break-after-page`/`break-inside-avoid`), `@hotelmind/ui` (`Button`, `Tooltip*`; a ficha não usa `Table*`), lucide-react (`Printer`), TanStack Query, Axios, React Router. Nenhuma dependência nova.

**Storage**: N/A

**Testing**: Vitest + React Testing Library + MSW (web); Playwright E2E com worker MSW (`VITE_E2E_MOCKS=true`), `window.print` substituído via `context.addInitScript`; Vitest + `app.inject` + repositórios em memória (api, caracterização)

**Target Platform**: navegador desktop da recepção (Chrome/Edge/Firefox atuais), impressão A4 retrato

**Project Type**: pnpm monorepo web application (`packages/web`, `packages/api`, `packages/.contracts`)

**Performance Goals**: janela de impressão em até 3 s após abrir a aba (SC-004): 2 requisições paralelas + 1 imagem

**Constraints**: multi-tenant estrito (hotel do JWT; a URL só tem o id da reserva); nenhum elemento de tela no papel; sem números mágicos (rótulos, mapas de formatação e rota como constantes nomeadas); textos pt-BR; componentes em `src/components/reservas/`

**Scale/Scope**: 1 rota/página nova, 1 layout novo, 1 componente novo, 3 hooks novos, 1 módulo `lib` novo, 1 tipo de view model novo, 2 arquivos alterados (modal, calendário), 0 endpoints novos, 0 contratos novos

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Contract-First | PASS | Nenhum tipo compartilhado novo. Web consome `Reserva`, `Hospede`, `FichaFnrh`, `HotelConfiguracaoDTO` de `@hotelmind/contracts`. O view model `FichaImpressao` é local ao front (`web/src/types/fnrh_impressao.ts`). |
| II. Clean Architecture | PASS | API inalterada. Web: regra pura de montagem/formatação em `lib/fnrh_impressao.ts`; dados em hooks (`use_fichas_fnrh_impressao`, `use_carregamento_imagem`, `use_impressao_automatica`); componente `FichaFnrhImpressao` apresentacional; a página só compõe. |
| III. SOLID | PASS | Cada hook tem uma razão para mudar (dados, imagem, disparo da impressão). O modal recebe `onImprimirFnrh` (DIP); `window.open`/`window.print` ficam na borda (página do calendário / página de impressão). |
| IV. Explicit | PASS | `imprimir` é injetado no hook de impressão automática; estados da página como união discriminada; 404 classificado explicitamente; sem `as` fora de fronteira (status do erro Axios via `isAxiosError`). Fallback de logotipo documentado (FR-009). |
| V. Low Coupling | PASS | Nenhum import entre pacotes além de `contracts` e `ui`; a nova página reutiliza endpoints existentes. |
| VI. Clean Code | PASS | snake_case em arquivos; listas de opções do modelo (`OPCOES_DOCUMENTO`/`GENERO`/`TRANSPORTE`/`MOTIVO`), mapas de documento/gênero, título da ficha e caminho da rota em constantes. |
| VII. Testability | PASS | Lógica pura testada sem DOM; hooks com MSW e dependências injetadas; `Image` e `window.print` substituíveis em teste. |
| Multi-tenancy | PASS | Ambos os endpoints usam `hotelId` do JWT; isolamento coberto por teste de API (404 para outro hotel) e cenário de página "Reserva não encontrada". |
| TDD | PASS | tasks.md ordena testes antes de cada produção. |

Re-check pós-design: PASS (sem mudanças).

## Project Structure

### Documentation (this feature)

```text
specs/033-fnrh-print/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui_contracts.md      # rota, props de componentes/hooks, contrato do view model
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/api/src/routes/reservas/
└── reservas_routes.spec.ts                       # + describe GET /reservas/:id (caracterização)

packages/web/src/
├── types/fnrh_impressao.ts                        # NEW view model plano (FichaImpressao, MarcaHotel, EstadoFichasImpressao, EstadoImagem)
├── lib/fnrh_impressao.ts (+ .spec.ts)             # NEW montar_fichas_impressao, OPCOES_*, resolver_marca_hotel, formatadores
├── hooks/
│   ├── use_fichas_fnrh_impressao.ts (+ .spec.tsx) # NEW reserva + configuração → estado discriminado
│   ├── use_carregamento_imagem.ts (+ .spec.ts)    # NEW ausente | carregando | carregada | falhou
│   └── use_impressao_automatica.ts (+ .spec.ts)   # NEW chama imprimir() uma vez quando pronto
├── components/reservas/
│   ├── ficha_fnrh_impressao.tsx (+ .spec.tsx)     # NEW uma ficha no modelo oficial (caixas, opções, assinatura), uma folha A4
│   └── modal_check_in_reserva.tsx (+ .spec.tsx)   # CHANGED botão Printer + prop onImprimirFnrh; remove texto
├── pages/
│   ├── _layouts/impressao.tsx (+ .spec.tsx)       # NEW guarda de auth sem chrome (print:min-h-0)
│   └── app/reservas/
│       ├── calendario.tsx                         # CHANGED handleImprimirFnrh (window.open)
│       ├── calendario_check_in.spec.tsx           # CHANGED cenário de abertura da aba
│       └── [id]/fnrh/impressao/index.tsx (+ index.spec.tsx)  # NEW FichasFnrhImpressaoPage
├── routes.tsx                                     # CHANGED rota sob ImpressaoLayout
├── mocks/
│   ├── reservas/reservas_handlers.ts              # CHANGED fixture de detalhe sem hóspedes
│   ├── hotel_configuracao/hotel_configuracao_e2e_handlers.ts  # NEW config com logo (só E2E)
│   └── browser.ts                                 # CHANGED registra handler E2E
└── tests/reservas/
    ├── calendario_imprimir_fnrh.e2e.ts            # NEW US1
    ├── calendario_check_in_fnrh.e2e.ts            # CHANGED US2 (texto removido)
    └── fnrh_impressao_erros.e2e.ts                # NEW US3
```

**Structure Decision**: Feature exclusivamente front-end em `packages/web`, seguindo `.claude/rules/front-end.md` (componentes em `components/reservas/`, página só com `index.tsx`, hooks em `hooks/`, MSW por domínio). A página de impressão fica fora do `AppLayout` para não imprimir sidebar/navbar, sob um layout próprio que replica apenas a guarda de autenticação. `packages/api` recebe só testes. `packages/.contracts` não muda.

## Design Notes

- **Abertura**: `calendario.tsx` ganha `handleImprimirFnrh(reserva)` → `window.open(rota_impressao_fnrh(id), '_blank', 'noopener,noreferrer')` (mesmo padrão de `handlePreencherFnrh`). A sessão está em `localStorage`, logo a nova aba já está autenticada.
- **Modal**: `ModalCheckInReserva` recebe `onImprimirFnrh: (reservation) => void`. O botão (`Button variant="outline" size="icon"`, `aria-label="Imprimir fichas FNRH"`, ícone `Printer` `aria-hidden`, envolto em `Tooltip`) é renderizado primeiro nas duas variações do rodapé; `disabled={!reservation || reservation.total_hospedes === 0}`. O `<p>` "O preenchimento é opcional." é removido.
- **Prontidão** (FR-013): `pronto = estado.tipo === 'pronta' && imagem !== 'carregando'`. O status da configuração não bloqueia (erro → sem marca). `use_impressao_automatica({ pronto, imprimir })` usa um `useRef` para disparar uma vez.
- **Marca**: `resolver_marca_hotel(config, imagem_falhou)` → `{ tipo: 'logo', src, alt }` | `{ tipo: 'nome', texto }` | `null`. `alt` = nome do hotel.
- **Folha A4 (uma ficha por folha)**: a página injeta `<style>{'@page { size: A4 portrait; margin: 12mm; }'}</style>` (constante `ESTILO_PAGINA_A4`, apenas enquanto montada). Cada `<article>` usa `break-inside-avoid` e `break-after-page` exceto a última (`last:break-after-auto`); em tela é um cartão `w-[210mm] p-[12mm]` com sombra; na impressão `print:h-[272mm] print:overflow-hidden print:p-0 print:w-auto print:mb-0 print:shadow-none` (a margem vem só do `@page`; 272 mm < 273 mm de área útil, logo nunca transborda para uma segunda folha). `ImpressaoLayout` usa `print:min-h-0` no `<main>` para que o `min-h-screen` de tela não force folha extra. Sem `Table` da `ui` (o padding das células estourava a folha). Controles de tela com `print:hidden`.
- **Modelo oficial** (`FichaFnrhImpressao`): título `FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES` + marca; subcomponentes locais `Campo` (caixa `role="group"` com `aria-label` = rótulo bilíngue e o valor), `Opcoes` (`role="radiogroup"` com itens `role="radio"` `aria-checked` e glifos `●`/`○` `aria-hidden`), `Linha` (grid de colunas) e `CaixaReservada` (`role="group"` com título). Caixas sem dado no sistema (órgão emissor, celular, redes sociais, procedência/destino, modelo/placa, horas, registro) saem vazias; "FNRH nº" mostra o código da reserva. Linha "Assinatura do Hóspede - Guest signature"; `radiogroup` com `aria-readonly="true"`; caixas `min-h-[13mm]`. Sem "Responsável".
- **Montagem** (`montar_fichas_impressao`): hóspedes por `posicao`; datas `AAAA-MM-DD` → `DD/MM/AAAA` por regex (sem fuso); `rg`→Identidade, `passaporte`→Passaporte; `cpf` → número na caixa CPF (e "Nº do documento" vazio); `M`/`Masculino`/`F`/`Feminino`→Masc./Fem.; transporte/motivo casados com `OPCOES_*` pelo rótulo completo ou pela parte PT, ou por alias dos valores reais dos formulários (`Embarcação`, `Negócios / Trabalho`, `Saúde / Tratamento`, `Visita a Parentes`...), sem diferenciar maiúsculas/acentos e ignorando espaços ao redor de "/"; residência = logradouro, complemento, bairro; `numero` = `numero_endereco` (caixa própria "Número - Number"); `uh` = `quarto.identificacao`; acompanhantes = `quantidade_adultos + quantidade_criancas` (vazio se 0).
- **Estados de erro**: 404 do Axios → `nao_encontrada`; `hospedes` vazio → `sem_fichas`; demais erros → `erro`. Título da aba via `usePageTitle`.
- **XSS**: valores renderizados como texto React (nunca `dangerouslySetInnerHTML`).

## Complexity Tracking

Sem violações.
