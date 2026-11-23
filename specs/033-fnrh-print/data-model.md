# Data Model: Impressão das Fichas FNRH (033)

Nenhuma mudança de banco, API ou `packages/.contracts`. Este documento descreve as fontes (contratos existentes) e o view model local do `web`.

## Fontes (existentes, `@hotelmind/contracts`)

| Tipo | Campos usados |
|---|---|
| `Reserva` | `id`, `codigo`, `check_in`, `check_out`, `quarto.identificacao`, `quantidade_adultos`, `quantidade_criancas`, `hospedes` |
| `Hospede` (estende `FichaFnrh`) | `id`, `posicao`, `nome_completo`, `data_nascimento`, `sexo`, `nacionalidade`, `profissao`, `tipo_documento`, `numero_documento`, `telefone`, `email`, `cep`, `logradouro`, `numero_endereco`, `complemento`, `bairro`, `cidade`, `estado`, `pais_residencia`, `motivo_viagem`, `meio_transporte` |
| `HotelConfiguracaoDTO` | `nome_fantasia`, `nome_hotel`, `tema?.logo_principal` |

`responsavel_posicao` e `quarto.categoria_nome` não são usados na impressão.

## View model (`packages/web/src/types/fnrh_impressao.ts`)

```text
MarcaHotel =
  | { tipo: 'logo'; src: string; alt: string }
  | { tipo: 'nome'; texto: string }

FichaImpressao {            // plano; todo campo de texto é '' quando vazio
  chave: string             // id do hóspede (key React)
  ordem: number             // X em "Hóspede X de N" (1..N, após ordenar por posição)
  total: number             // N
  nome: string
  nascimento: string        // DD/MM/AAAA
  nacionalidade: string
  profissao: string
  numero_documento: string
  telefone: string
  email: string
  residencia: string        // logradouro, complemento, bairro (vazios omitidos, ", ")
  numero: string            // numero_endereco (caixa "Número - Number")
  cidade: string
  estado: string
  cep: string
  pais: string              // pais_residencia
  documento: string         // rótulo completo da opção marcada em OPCOES_DOCUMENTO, ou ''
  genero: string            // idem OPCOES_GENERO
  transporte: string        // idem OPCOES_TRANSPORTE
  motivo: string            // idem OPCOES_MOTIVO
  uh: string                // quarto.identificacao
  check_in: string          // DD/MM/AAAA
  check_out: string         // DD/MM/AAAA
  acompanhantes: string     // quantidade_adultos + quantidade_criancas; '' se 0
}

EstadoFichasImpressao =
  | { tipo: 'carregando' }
  | { tipo: 'nao_encontrada' }
  | { tipo: 'sem_fichas' }
  | { tipo: 'erro' }
  | { tipo: 'pronta'; reserva_codigo: string; fichas: FichaImpressao[]; logo_src: string | null; nome_hotel: string | null }

EstadoImagem = 'ausente' | 'carregando' | 'carregada' | 'falhou'
```

## Regras de montagem (`lib/fnrh_impressao.ts`)

Listas de opções exportadas (rótulos exatos do modelo oficial da FNRH):

| Constante | Opções |
|---|---|
| `OPCOES_DOCUMENTO` | Identidade - Identity card · Passaporte - Passport · Certidão de Nasc. - Birth certificate |
| `OPCOES_GENERO` | Masc. - Male · Fem. - Female |
| `OPCOES_TRANSPORTE` | Avião - Plane · Ônibus - Bus · Navio/Barco - Ship/Ferry Boat · Automóvel - Car · Moto - Motorcycle · Trem - Train · Outro - Other |
| `OPCOES_MOTIVO` | Lazer/Férias - Leisure/Vacation · Congresso/Feira - Convention - Fair · Estudos/Cursos - Studies/Courses · Saúde - Health · Negócios - Business · Parentes/amigos - Relatives/Friends · Religião - Religion · Compras - Shopping · Outro - Other |

Formatação:

- Datas (`data_nascimento`, `check_in`, `check_out`): 10 primeiros caracteres `AAAA-MM-DD` (regex) → `DD/MM/AAAA`, sem conversão de fuso; inválida/nula → `''`.
- `documento`: `rg` → Identidade - Identity card, `passaporte` → Passaporte - Passport; `cpf`, `outro`, nulo → `''` ("Certidão de Nasc." nunca é marcada automaticamente).
- `cpf` / `numero_documento`: com `tipo_documento === 'cpf'`, `cpf` = número aparado e `numero_documento` = `''`; nos demais casos `cpf` = `''` e `numero_documento` = número aparado.
- `genero`: `sexo` normalizado: `m`/`masculino` → `Masc. - Male`, `f`/`feminino` → `Fem. - Female`; `Outro`, desconhecido ou nulo → `''`.
- `transporte` / `motivo`: valor salvo normalizado (NFD sem diacríticos, minúsculas, espaços ao redor de `/` removidos, espaços colapsados, aparado) comparado com cada opção inteira e com a parte antes de `' - '`; se nada coincide, mapa de alias dos valores reais dos formulários (transporte: `embarcacao`/`navio`/`barco` → Navio/Barco; motivo: `negocios/trabalho`/`trabalho` → Negócios, `saude/tratamento` → Saúde, `visita a parentes`/`parentes`/`amigos` → Parentes/amigos); senão `''`. `Outro` marca "Outro - Other".
- Demais campos: string aparada; nulo/vazio → `''`.
- Hóspedes ordenados por `posicao` crescente; `ordem` = índice + 1; `total` = quantidade de hóspedes; `hospedes` ausente/vazio → `[]`.

`resolver_marca_hotel({ logo_src, nome_hotel, estado_imagem })`:

| Entrada | Saída |
|---|---|
| `logo_src` presente e `estado_imagem` ≠ `falhou` | `{ tipo: 'logo', src, alt: nome_hotel ?? 'Logotipo do hotel' }` |
| sem logo ou `falhou`, `nome_hotel` presente | `{ tipo: 'nome', texto: nome_hotel }` |
| nenhum dos dois (configuração com erro) | `null` |

`nome_exibicao_hotel(config)` = `nome_fantasia` aparado, senão `nome_hotel` aparado, senão `null`.

## Transições da página

Ver tabela "Página de impressão" em [spec.md](./spec.md#estados). `pronto_para_imprimir = estado.tipo === 'pronta' && estado_imagem !== 'carregando'`.
