# UI Contracts: Impressão das Fichas FNRH (033)

Sem contratos novos em `packages/.contracts` nem endpoints novos. Contratos internos do `web` que testes e produção devem respeitar.

## Rota

| Caminho | Layout | Página | Auth |
|---|---|---|---|
| `/reservas/:id/fnrh/impressao` | `ImpressaoLayout` (`pages/_layouts/impressao.tsx`) | `FichasFnrhImpressaoPage` (`pages/app/reservas/[id]/fnrh/impressao/index.tsx`) | sessão obrigatória; sem sessão → `/login` |

Helper: `rota_impressao_fnrh(reserva_id: string): string` em `lib/fnrh_impressao.ts` → `/reservas/${id}/fnrh/impressao`.

## Endpoints consumidos (existentes)

| Método | Caminho | Uso | Erros tratados |
|---|---|---|---|
| GET | `/reservas/:id` | reserva + hóspedes (`Reserva`) | 404 → "Reserva não encontrada"; outros → "Não foi possível carregar as fichas FNRH"; 401 → interceptor existente |
| GET | `/hoteis/configuracao` | `HotelConfiguracaoDTO` (nome, `tema.logo_principal`) | qualquer erro → cabeçalho sem marca, impressão segue |

## Componentes

### `ModalCheckInReserva` (alterado)

```ts
interface ModalCheckInReservaProps {
  // ...props existentes
  onImprimirFnrh: (reservation: Reservation) => void   // NOVO
}
```

- Botão: role `button`, nome acessível `Imprimir fichas FNRH`, ícone `Printer`, dica (tooltip) `Imprimir fichas FNRH`.
- Presente nas duas variações do rodapé, antes dos outros botões.
- `disabled` quando `!reservation || reservation.total_hospedes === 0`.
- Clique → `onImprimirFnrh(reservation)`; não chama `onConfirmar` nem `onOpenChange`.
- Texto `O preenchimento é opcional.` não existe mais.

### `FichaFnrhImpressao` (novo, `components/reservas/ficha_fnrh_impressao.tsx`)

```ts
interface FichaFnrhImpressaoProps {
  ficha: FichaImpressao
  marca: MarcaHotel | null
}
```

- Raiz `<article aria-label="Ficha FNRH - Hóspede X de N">` com `break-after-page break-inside-avoid last:break-after-auto`; em tela `w-[210mm] p-[12mm]` com sombra; na impressão `print:h-[272mm] print:overflow-hidden print:p-0 print:w-auto print:mb-0 print:shadow-none`. Nenhuma `table` (não usa `Table` da `ui`).
- Cabeçalho: heading `FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES`; `<img src alt>` quando `marca.tipo === 'logo'`; texto do nome quando `'nome'`; nada quando `null`. Código da reserva, suíte, período e "Hóspede X de N" não aparecem como texto.
- Cada campo: `role="group"` com nome acessível = rótulo bilíngue exato (ex.: `Nome completo - Full name`, `Nº do documento - Document number`, `Residência permanente - Permanent Address`, `UH nº - Room`, `CPF`) contendo o rótulo e o valor (vazio quando `''`). Lista completa e ordem em spec FR-010.
- Listas de opções: `role="radiogroup"` com nome = rótulo (`Documento de identificação - Travel Document`, `Gênero - Gender`, `Meio de transporte - Arriving by`, `Motivo da viagem - Purpose of trip`); um `role="radio"` por item de `OPCOES_DOCUMENTO`/`OPCOES_GENERO`/`OPCOES_TRANSPORTE`/`OPCOES_MOTIVO`, nome = rótulo da opção, `aria-checked="true"` só na opção igual a `ficha.documento`/`genero`/`transporte`/`motivo`; glifo `●`/`○` com `aria-hidden`.
- Texto `Assinatura do Hóspede - Guest signature` sobre uma linha. Listas: `radiogroup` com `aria-readonly="true"`; documento: `Identidade - Identity card`, `Passaporte - Passport`, `Certidão de Nasc. - Birth certificate`. Caixas `Modelo - Model` e `Placa - Plate`. Campo `CPF` exibe `ficha.cpf` (só quando `tipo_documento` é `cpf`; então `Nº do documento` fica vazio).
- Caixas reservadas: `role="group"` `PARA USO DO MEIO DE HOSPEDAGEM` (UH nº - Room = `uh`, Check-in = `check_in`, Hora - Time, Acompanhantes nº - Companions = `acompanhantes`, FNRH nº = `codigo_reserva`, Check-out = `check_out`, Hora - Time, Registro - Record). Nenhum texto/grupo com "Embratur" é renderizado.
- Valores só como filhos React (texto literal, nunca HTML).

### `FichasFnrhImpressaoPage` (nova)

- Estados → saída: `carregando` → `role="status"` "Carregando fichas FNRH..."; `nao_encontrada` / `sem_fichas` / `erro` → `role="alert"` com as mensagens da spec (FR-015); `pronta` → botão `Imprimir` (`print:hidden`, chama `window.print()`) + um `FichaFnrhImpressao` por ficha + `<style>` `@page { size: A4 portrait; margin: 12mm; }`.
- Título do documento: `Fichas FNRH - Reserva <código>`.

### `ImpressaoLayout` (`pages/_layouts/impressao.tsx`)

- Sem sessão → `<Navigate to="/login" replace />`; senão `<main className="min-h-screen bg-muted print:min-h-0 print:bg-white"><Outlet /></main>` (sem sidebar/navbar).

## Módulo `lib/fnrh_impressao.ts` (exports)

`rota_impressao_fnrh`, `montar_fichas_impressao(reserva): FichaImpressao[]`, `nome_exibicao_hotel`, `resolver_marca_hotel`, `LOGO_ALT_PADRAO`, `OPCOES_DOCUMENTO`, `OPCOES_GENERO`, `OPCOES_TRANSPORTE`, `OPCOES_MOTIVO` (regras em [data-model.md](../data-model.md)).

## Hooks

```ts
useFichasFnrhImpressao(reserva_id: string): EstadoFichasImpressao
useCarregamentoImagem(src: string | null): EstadoImagem
useImpressaoAutomatica(params: { pronto: boolean; imprimir: () => void }): void  // chama imprimir uma vez por montagem
```
