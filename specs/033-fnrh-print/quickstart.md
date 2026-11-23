# Quickstart: Impressão das Fichas FNRH (033)

## Testes automatizados (rodar só os arquivos da feature)

```bash
# web (unit/integration)
pnpm --filter web exec vitest run \
  src/lib/fnrh_impressao.spec.ts \
  src/hooks/use_fichas_fnrh_impressao.spec.tsx \
  src/hooks/use_carregamento_imagem.spec.ts \
  src/hooks/use_impressao_automatica.spec.ts \
  src/components/reservas/ficha_fnrh_impressao.spec.tsx \
  src/components/reservas/modal_check_in_reserva.spec.tsx \
  src/pages/_layouts/impressao.spec.tsx \
  "src/pages/app/reservas/[id]/fnrh/impressao/index.spec.tsx" \
  src/pages/app/reservas/calendario_check_in.spec.tsx

# web (E2E, MSW no navegador)
pnpm --filter web exec playwright test \
  src/tests/reservas/calendario_imprimir_fnrh.e2e.ts \
  src/tests/reservas/calendario_check_in_fnrh.e2e.ts \
  src/tests/reservas/fnrh_impressao_erros.e2e.ts

# api (caracterização)
pnpm --filter api exec vitest run src/routes/reservas/reservas_routes.spec.ts

pnpm biome check --write packages/web packages/api
```

## Validação manual

1. `pnpm --filter api dev` e `pnpm --filter web dev`; entrar como equipe do hotel.
2. Em Configurações do hotel > Identidade visual, definir o "Logotipo Principal (Fundo Claro)".
3. Calendário → selecionar uma reserva com 2 hóspedes → "Check-in". Esperado: sem o texto "O preenchimento é opcional."; botão com ícone de impressora no rodapé.
4. Clicar na impressora. Esperado: nova aba em `/reservas/<id>/fnrh/impressao`, a pré-visualização de impressão do navegador abre sozinha (com destino "Salvar como PDF" ou impressora), com exatamente 2 folhas A4 (uma ficha inteira por folha, margens de 12 mm, nenhuma segunda folha por ficha); cada ficha no modelo oficial da FNRH: título "FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES", logotipo, caixas com rótulos em português e inglês, opções marcadas (●) para documento/gênero/transporte/motivo quando houver dado, linha "Assinatura do Hóspede - Guest signature" e as caixas "PARA USO DO MEIO DE HOSPEDAGEM" (UH, check-in/out, acompanhantes) (sem nenhuma referência à Embratur); sem tabelas e sem "Responsável"; caixas vazias para fichas pendentes. O modal continua aberto na aba original e a reserva não fez check-in.
   - Verificar em Chrome/Edge e Firefox, papel A4, margens "Padrão": a contagem de páginas da pré-visualização é igual ao número de hóspedes.
5. Cancelar a impressão e clicar "Imprimir": a janela reabre; o botão não aparece na pré-visualização.
6. Remover o logotipo e repetir: cabeçalho mostra o nome fantasia.
7. Abrir a URL com id de reserva de outro hotel: "Reserva não encontrada", sem janela de impressão.
