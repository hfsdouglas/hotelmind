# Research: Impressão das Fichas FNRH (033)

## R1. Como abrir a janela de impressão em nova aba

- **Decision**: Rota SPA autenticada `/reservas/:id/fnrh/impressao` aberta com `window.open(..., '_blank', 'noopener,noreferrer')`; a página chama `window.print()` uma vez quando os dados e o logotipo estão resolvidos.
- **Rationale**: Reaproveita o padrão de "Preencher FNRH" (spec 032), a sessão em `localStorage` e os endpoints existentes. Não há como chamar `print()` de uma aba aberta com `noopener` a partir da aba de origem; a própria aba precisa disparar.
- **Revisão (modelo oficial)**: o pedido de "abrir como a tela de PDF do navegador, com opção de salvar e de imprimir" é atendido pela própria pré-visualização de `window.print()` (destino "Salvar como PDF" ou impressora). Nenhuma biblioteca de PDF foi adicionada.
- **Alternatives**: iframe oculto na aba do calendário (não atende "abrir em nova aba"); PDF gerado no servidor ou no cliente (jsPDF/react-pdf) (dependência nova, endpoint novo, fora do pedido); `window.open` sem `noopener` e chamar `print()` da origem (expõe `window.opener`, condição de corrida com o carregamento).

## R2. Layout da página

- **Decision**: Novo `ImpressaoLayout` (`pages/_layouts/impressao.tsx`) com apenas a guarda `isAuthenticated → Navigate('/login')` e `<Outlet />`.
- **Rationale**: `AppLayout` tem sidebar, navbar, banner e `overflow-hidden` com `h-screen`, o que corta conteúdo multipágina na impressão.
- **Alternatives**: esconder chrome com `print:hidden` dentro do `AppLayout` (o container `h-screen overflow-hidden` ainda limita a impressão a uma folha; acoplamento de layout global com uma página).

## R3. Logotipo "tema light"

- **Decision**: `tema.logo_principal` (rotulado "Logotipo Principal (Fundo Claro)" na seção de identidade visual). Fallback: `nome_fantasia`, depois `nome_hotel`, em texto. Configuração com erro → só título.
- **Rationale**: É o único logotipo do hotel destinado a fundo claro; a ficha é impressa em papel branco. A marca SuiteSync em `public/` é da plataforma.
- **Alternatives**: `logo_escuro` (feito para fundo escuro); logotipo da plataforma (não é a identidade do hotel).

## R4. Esperar o logotipo antes de imprimir

- **Decision**: Hook `use_carregamento_imagem(src)` pré-carrega com `new Image()` e devolve `ausente | carregando | carregada | falhou`; a impressão espera sair de `carregando`.
- **Rationale**: Chamar `print()` antes do `onload` imprime o cabeçalho sem a imagem. Um único pré-carregamento atende N fichas (o navegador reusa o cache).
- **Alternatives**: `onLoad` em cada `<img>` (N callbacks, agregação mais complexa); timeout fixo (frágil, número mágico).

## R5. Folha A4, uma ficha por folha

- **Decision**: `@page { size: A4 portrait; margin: 12mm }` via `<style>` montado pela página; `break-after-page` entre fichas, `break-inside-avoid` em cada ficha, `last:break-after-auto`; na impressão o `<article>` tem `print:h-[272mm] print:overflow-hidden print:p-0` (a margem vem só do `@page`) e o `<main>` do `ImpressaoLayout` tem `print:min-h-0`; `print:hidden` nos controles.
- **Rationale**: A versão anterior somava `p-[12mm]` do cartão às margens do `@page`, usava `min-h-[297mm]` e tabelas da `ui` com `p-4` por célula, e transbordava para uma segunda folha. Com altura fixa abaixo da área útil (297 − 2 × 12 = 273 mm) e layout compacto em caixas, cada ficha cabe em uma folha; qualquer excesso é cortado em vez de gerar folha extra.
- **Alternatives**: regra global em `index.css` (afeta qualquer impressão da app); `transform: scale` para encolher (fontes imprevisíveis entre navegadores); manter tabelas com padding reduzido (não reproduz o modelo oficial).

## R5b. Layout do modelo oficial

- **Decision**: Reproduzir a FNRH oficial com CSS grid: caixas com borda (`Campo`, `role="group"` + `aria-label` = rótulo bilíngue "PT - EN"), listas de opções (`Opcoes`, `role="radiogroup"`/`role="radio"` + `aria-checked`, glifos `●`/`○`), linha de assinatura e caixa reservada (meio de hospedagem); sem caixa nem texto da Embratur (decisão do usuário). View model plano com o rótulo da opção marcada.
- **Rationale**: Pedido explícito ("parecida com esse modelo", "labels em português e inglês"). Os papéis ARIA tornam as caixas e as opções marcadas verificáveis por `getByRole` sem depender de classes. Campos do modelo sem fonte no sistema saem vazios para preenchimento à mão. "Responsável" não existe no modelo e foi removido.
- **Alternatives**: `<input type="radio" disabled>` (aparência varia por navegador na impressão); imagem de fundo do formulário oficial com valores sobrepostos (frágil, depende de posicionamento absoluto).

## R6. Dados completos dos hóspedes

- **Decision**: Usar `GET /reservas/:id` (retorna `hospedes: Hospede[]` com todos os campos de `FichaFnrh`, incl. endereço). O `CalendarioHospede` do calendário (só `posicao`, `nome`, `ficha_status`) não é suficiente.
- **Rationale**: Endpoint já escopado por `hotelId` do JWT, retorna 404 para outro hotel. Falta teste de caracterização do GET por id (hoje só existe para o PATCH de status): adicionado em tasks.

## R7. Testar `window.print`

- **Decision**: Unit/página: `vi.spyOn(window, 'print').mockImplementation(() => {})` e `imprimir` injetado no hook. E2E: `page.context().addInitScript` substitui `window.print` por um contador em todas as páginas do contexto (inclui a nova aba), e o teste lê o contador.
- **Rationale**: A janela nativa bloqueia o Playwright; jsdom não implementa `print`.

## R8. Logotipo no E2E

- **Decision**: Handler só de E2E `hotel_configuracao_e2e_handlers.ts` (registrado antes dos handlers padrão em `mocks/browser.ts`) retorna `nome_fantasia` e `tema.logo_principal` como data URL SVG. Unit tests continuam com `tema: null` por padrão e usam `server.use` para variações.
- **Rationale**: Requisições atendidas pelo service worker do MSW não passam por `page.route`; seguir o padrão existente `auth_e2e_handlers.ts`. Nenhum outro E2E consome a configuração do hotel.
