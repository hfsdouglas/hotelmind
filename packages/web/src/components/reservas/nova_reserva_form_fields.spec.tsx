import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { useNovaReservaForm } from '@/hooks/use_nova_reserva_form'
import { VALID_MASTER_PASSWORD } from '@/mocks/auth/discount_authorization_handlers'
import { LOOKUP_SINGLE_PHONE } from '@/mocks/guests/guests_handlers'
import { hotel_configuration_handler } from '@/mocks/hotel_configuracao/hotel_configuracao_handlers'
import { QUARTO_101_ID, QUARTO_102_ID } from '@/mocks/quartos/quartos_handlers'
import {
  REGIME_MEIA_PENSAO_ID,
  REGIME_PENSAO_COMPLETA_ID,
} from '@/mocks/regimes_alimentacao/regimes_alimentacao_handlers'
import { server } from '@/mocks/server'
import { make_tarifario } from '@/mocks/tarifarios/tarifarios_handlers'
import {
  AuthSessionProvider,
  type DiscountPolicySession,
  LIMIT_10_POLICY,
  MASTER_POLICY,
  UNLIMITED_POLICY,
} from '@/tests/utils/auth_session'
import type { QuartoPreferido } from '@/types/calendar_range_selection'
import { NovaReservaFormFields } from './nova_reserva_form_fields'

const BASE_URL = 'http://localhost:3000'
const QUARTO_PREFERIDO_101: QuartoPreferido = {
  id: '00000000-0000-4000-8000-000000000101',
  identificacao: '101',
}

interface HarnessProps {
  quartoPreferido?: QuartoPreferido
  com_datas?: boolean
}

function Harness({ quartoPreferido, com_datas = true }: HarnessProps) {
  const controller = useNovaReservaForm({
    valoresIniciais: com_datas
      ? { check_in: '2026-12-01', check_out: '2026-12-04' }
      : undefined,
    onSuccess: () => {},
  })
  return (
    <NovaReservaFormFields
      controller={controller}
      quartoPreferido={quartoPreferido}
    />
  )
}

function render_fields(props: HarnessProps = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <Harness {...props} />
    </QueryClientProvider>
  )
}

async function choose_regime(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('button', { name: /Pensão Completa/ })
  )
}

function only_suite_102_available() {
  server.use(
    http.get(`${BASE_URL}/reservas/disponibilidade`, () =>
      HttpResponse.json([
        {
          quarto_id: QUARTO_102_ID,
          identificacao: '102',
          categoria_id: 'categoria-1',
          categoria_nome: 'Suíte Luxo',
          limite_hospedes: 3,
          valor_total: '900.00',
        },
      ])
    )
  )
}

const AVISO_101 =
  'A suíte 101 não está disponível para os critérios informados. Escolha outra suíte.'

describe('NovaReservaFormFields - structure', () => {
  it('renders every section title', () => {
    render_fields()

    for (const title of [
      'Período e Hóspedes',
      'Parceiro Comercial',
      'Regime de Alimentação',
      'Acomodação',
      'Dados do Titular da Reserva',
    ]) {
      expect(screen.getByText(title)).toBeInTheDocument()
    }
    expect(screen.queryByText(/Passo/i)).not.toBeInTheDocument()
  })

  it('renders the field labels', () => {
    render_fields()

    for (const label of [
      'Data de Check-in *',
      'Data de Check-out *',
      'Adultos *',
      'Crianças',
      'Nome Completo *',
      'Celular / WhatsApp *',
      'E-mail',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
  })

  it('shows the initial dates in the date fields', () => {
    render_fields()

    expect(screen.getByLabelText('Data de Check-in *')).toHaveValue(
      '01/12/2026'
    )
    expect(screen.getByLabelText('Data de Check-out *')).toHaveValue(
      '04/12/2026'
    )
  })

  it('does not render its own form element or action buttons', () => {
    const { container } = render_fields()

    expect(container.querySelector('form')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull()
  })
})

describe('NovaReservaFormFields - preferred suite', () => {
  it('selects the preferred suite automatically once it is available', async () => {
    const user = userEvent.setup()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await choose_regime(user)

    expect(
      await screen.findByText(/Proposta selecionada: Suíte 101/)
    ).toBeInTheDocument()
    expect(screen.queryByText(AVISO_101)).toBeNull()
  })

  it('warns and selects nothing when the preferred suite is not available', async () => {
    only_suite_102_available()
    const user = userEvent.setup()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await choose_regime(user)

    expect(await screen.findByText(AVISO_101)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(AVISO_101)
    expect(
      screen.getByRole('button', { name: /Suíte 102/ })
    ).toBeInTheDocument()
    expect(screen.queryByText(/Proposta selecionada/)).toBeNull()
  })

  it('never selects a suite that the hotel availability did not return (tenant scope)', async () => {
    only_suite_102_available()
    const user = userEvent.setup()
    render_fields({
      quartoPreferido: {
        id: '00000000-0000-4000-8000-0000000000ff',
        identificacao: '999',
      },
    })

    await choose_regime(user)

    expect(
      await screen.findByText(
        'A suíte 999 não está disponível para os critérios informados. Escolha outra suíte.'
      )
    ).toBeInTheDocument()
    expect(screen.queryByText(/Proposta selecionada/)).toBeNull()
  })

  it('does not override the suite the operator chose after the preferred one', async () => {
    const user = userEvent.setup()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })
    await choose_regime(user)
    await screen.findByText(/Proposta selecionada: Suíte 101/)

    await user.click(screen.getByRole('button', { name: /Suíte 102/ }))

    await waitFor(() =>
      expect(
        screen.getByText(/Proposta selecionada: Suíte 102/)
      ).toBeInTheDocument()
    )
    expect(screen.queryByText(/Proposta selecionada: Suíte 101/)).toBeNull()
  })

  it('shows no warning and selects no suite without a preferred suite', async () => {
    const user = userEvent.setup()
    render_fields()

    await choose_regime(user)

    expect(
      await screen.findByRole('button', { name: /Suíte 101/ })
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByText(/Proposta selecionada/)).toBeNull()
  })

  it('shows no warning before the availability can be queried', () => {
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101, com_datas: false })

    expect(screen.queryByText(AVISO_101)).toBeNull()
  })
})

describe('NovaReservaFormFields - regimes for the preferred suite', () => {
  function tarifarios_responding(data: unknown[], delay_ms = 0) {
    server.use(
      http.get(`${BASE_URL}/tarifarios`, async () => {
        if (delay_ms) await new Promise(r => setTimeout(r, delay_ms))
        return HttpResponse.json({
          data,
          meta: {
            pagina: 1,
            limite: 250,
            total: data.length,
            ultima_pagina: 1,
          },
        })
      })
    )
  }

  it('shows only the regimes available for the suite when opened with period and suite', async () => {
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    expect(
      await screen.findByRole('button', { name: /Pensão Completa/ })
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Meia Pensão/ })).toBeNull()
  })

  it('does not flash the full regime list while the suite regimes load', async () => {
    tarifarios_responding([make_tarifario()], 200)
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await new Promise(r => setTimeout(r, 80))
    expect(screen.queryByRole('button', { name: /Meia Pensão/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Pensão Completa/ })).toBeNull()

    expect(
      await screen.findByRole('button', { name: /Pensão Completa/ })
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Meia Pensão/ })).toBeNull()
  })

  it('shows an explicit empty message instead of all regimes when the suite has none', async () => {
    tarifarios_responding([])
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    expect(await screen.findByText(/nenhum regime/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pensão/ })).toBeNull()
  })
})

describe('NovaReservaFormFields - opened without period and suite', () => {
  it('shows every active regime before any date is typed', async () => {
    render_fields({ com_datas: false })

    expect(
      await screen.findByRole('button', { name: /Pensão Completa/ })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: /Meia Pensão/ })
    ).toBeInTheDocument()
  })

  it('loads the suites only after dates and regime are set', async () => {
    const user = userEvent.setup()
    render_fields({ com_datas: false })

    await screen.findByRole('button', { name: /Meia Pensão/ })
    expect(screen.queryByRole('button', { name: /Suíte 101/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: /Meia Pensão/ }))
    expect(screen.queryByRole('button', { name: /Suíte 101/ })).toBeNull()

    await user.type(screen.getByLabelText('Data de Check-in *'), '01122026')
    await user.type(screen.getByLabelText('Data de Check-out *'), '04122026')

    expect(
      await screen.findByRole('button', { name: /Suíte 101/ })
    ).toBeInTheDocument()
  })

  it('never calls the tarifarios lookup without a preferred suite', async () => {
    let chamadas = 0
    server.use(
      http.get(`${BASE_URL}/tarifarios`, () => {
        chamadas += 1
        return HttpResponse.json({ data: [], meta: {} })
      })
    )
    render_fields({ com_datas: false })

    await screen.findByRole('button', { name: /Meia Pensão/ })
    expect(chamadas).toBe(0)
  })
})

const MENSAGEM_VAZIA = /nenhum regime de alimentação/i
const MENSAGEM_ERRO = /não foi possível carregar os regimes/i
const TEXTO_CARREGANDO = /consultando regimes|carregando regimes/i

function delay_json(path: string, body: unknown, ms: number) {
  server.use(
    http.get(`${BASE_URL}${path}`, async () => {
      await new Promise(r => setTimeout(r, ms))
      return HttpResponse.json(body)
    })
  )
}

function fail_with_500(path: string) {
  server.use(
    http.get(`${BASE_URL}${path}`, () =>
      HttpResponse.json({ message: 'Falha' }, { status: 500 })
    )
  )
}

describe('NovaReservaFormFields - loading and error states of the regimes', () => {
  const LISTA_VAZIA = {
    data: [],
    meta: { pagina: 1, limite: 250, total: 0, ultima_pagina: 1 },
  }

  it.each([
    ['without a preferred suite', undefined],
    ['with a preferred suite', QUARTO_PREFERIDO_101],
  ])('shows a loading text and never the empty message while the regimes load %s', async (_label, quartoPreferido) => {
    delay_json('/regimes_alimentacao', LISTA_VAZIA, 200)
    render_fields({ quartoPreferido, com_datas: false })

    await new Promise(r => setTimeout(r, 80))
    expect(screen.getByText(TEXTO_CARREGANDO)).toBeInTheDocument()
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
  })

  it('shows all regimes once a delayed regimes query resolves (no preferred suite)', async () => {
    const regimes = [REGIME_PENSAO_COMPLETA_ID, REGIME_MEIA_PENSAO_ID].map(
      (id, i) => ({
        id,
        titulo: i === 0 ? 'Pensão Completa' : 'Meia Pensão',
        cor_pulseira: '#10B981',
        descricao: null,
        ativo: true,
      })
    )
    delay_json(
      '/regimes_alimentacao',
      {
        data: regimes,
        meta: { pagina: 1, limite: 250, total: 2, ultima_pagina: 1 },
      },
      150
    )
    render_fields({ com_datas: false })

    await new Promise(r => setTimeout(r, 50))
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
    expect(
      await screen.findByRole('button', { name: /Pensão Completa/ })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: /Meia Pensão/ })
    ).toBeInTheDocument()
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
  })

  it('never exposes the full list while the quartos lookup is loading', async () => {
    delay_json(
      '/quartos',
      {
        data: [
          {
            id: QUARTO_101_ID,
            categoria_id: '00000000-0000-4000-8000-0000000000c1',
            identificacao: '101',
          },
        ],
        meta: { pagina: 1, limite: 250, total: 1, ultima_pagina: 1 },
      },
      250
    )
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await new Promise(r => setTimeout(r, 100))
    expect(screen.queryByRole('button', { name: /Pensão/ })).toBeNull()
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
    expect(screen.getByText(TEXTO_CARREGANDO)).toBeInTheDocument()
  })

  it('never shows the empty message while the tarifarios lookup is loading', async () => {
    delay_json('/tarifarios', LISTA_VAZIA, 200)
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await new Promise(r => setTimeout(r, 80))
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
    expect(screen.queryByRole('button', { name: /Pensão/ })).toBeNull()
  })

  it.each([
    ['quartos', '/quartos'],
    ['tarifarios', '/tarifarios'],
  ])('fails closed with an error message when %s errors', async (_label, path) => {
    fail_with_500(path)
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    expect(await screen.findByText(MENSAGEM_ERRO)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pensão/ })).toBeNull()
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
    expect(
      screen.queryByText(
        'Nenhum regime de alimentação disponível para esta suíte.'
      )
    ).toBeNull()
  })

  it.each([
    ['without a preferred suite', undefined],
    ['with a preferred suite', QUARTO_PREFERIDO_101],
  ])('shows the error message instead of loading forever when the regimes query errors %s', async (_label, quartoPreferido) => {
    fail_with_500('/regimes_alimentacao')
    render_fields({ quartoPreferido, com_datas: false })

    expect(await screen.findByText(MENSAGEM_ERRO)).toBeInTheDocument()
    expect(screen.queryByText(TEXTO_CARREGANDO)).toBeNull()
    expect(screen.queryByText(MENSAGEM_VAZIA)).toBeNull()
  })
})

function selected_regime_buttons() {
  return screen
    .queryAllByRole('button', { name: /Pensão|Meia/ })
    .filter(b => within(b).queryByText('Selecionado ✓'))
}

function track_availability() {
  const calls: URLSearchParams[] = []
  server.use(
    http.get(`${BASE_URL}/reservas/disponibilidade`, ({ request }) => {
      calls.push(new URL(request.url).searchParams)
      return HttpResponse.json([
        {
          quarto_id: QUARTO_101_ID,
          identificacao: '101',
          categoria_id: 'categoria-1',
          categoria_nome: 'Suíte Luxo',
          limite_hospedes: 2,
          valor_total: '900.00',
        },
        {
          quarto_id: QUARTO_102_ID,
          identificacao: '102',
          categoria_id: 'categoria-1',
          categoria_nome: 'Suíte Luxo',
          limite_hospedes: 3,
          valor_total: '900.00',
        },
      ])
    })
  )
  return calls
}

describe('NovaReservaFormFields - first regime preselected for period and suite', () => {
  it('selects the first regime and ticks the preferred suite without any click', async () => {
    const calls = track_availability()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    expect(
      await screen.findByText(/Proposta selecionada: Suíte 101/)
    ).toBeInTheDocument()
    const botao = screen.getByRole('button', { name: /Pensão Completa/ })
    expect(within(botao).getByText('Selecionado ✓')).toBeInTheDocument()
    expect(calls.length).toBeGreaterThan(0)
    expect(
      calls.every(
        c => c.get('regime_alimentacao_id') === REGIME_PENSAO_COMPLETA_ID
      )
    ).toBe(true)
    expect(calls[0].has('hotel_id')).toBe(false)
  })

  it('preselects nothing and never queries availability without a preferred suite', async () => {
    const calls = track_availability()
    render_fields()

    await screen.findByRole('button', { name: /Meia Pensão/ })
    await new Promise(r => setTimeout(r, 150))

    expect(selected_regime_buttons()).toHaveLength(0)
    expect(screen.queryByText(/Proposta selecionada/)).toBeNull()
    expect(calls).toHaveLength(0)
  })

  it('preselects nothing and never queries availability without a period', async () => {
    const calls = track_availability()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101, com_datas: false })

    await screen.findByRole('button', { name: /Pensão Completa/ })
    await new Promise(r => setTimeout(r, 150))

    expect(selected_regime_buttons()).toHaveLength(0)
    expect(calls).toHaveLength(0)
  })

  it('preselects nothing when the suite category has no regime', async () => {
    const calls = track_availability()
    server.use(
      http.get(`${BASE_URL}/tarifarios`, () =>
        HttpResponse.json({
          data: [],
          meta: { pagina: 1, limite: 250, total: 0, ultima_pagina: 1 },
        })
      )
    )
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    expect(await screen.findByText(/nenhum regime/i)).toBeInTheDocument()
    await new Promise(r => setTimeout(r, 150))

    expect(selected_regime_buttons()).toHaveLength(0)
    expect(calls).toHaveLength(0)
  })

  it('preselects nothing when the regimes lookup fails', async () => {
    const calls = track_availability()
    fail_with_500('/tarifarios')
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })

    await screen.findByText(MENSAGEM_ERRO)
    await new Promise(r => setTimeout(r, 100))

    expect(calls).toHaveLength(0)
  })

  it('keeps the regime the operator picks afterwards and re-ticks the suite', async () => {
    const calls = track_availability()
    server.use(
      http.get(`${BASE_URL}/tarifarios`, () =>
        HttpResponse.json({
          data: [
            make_tarifario({ id: 't1' }),
            make_tarifario({
              id: 't2',
              regime_alimentacao_id: REGIME_MEIA_PENSAO_ID,
              regime_alimentacao: {
                id: REGIME_MEIA_PENSAO_ID,
                titulo: 'Meia Pensão',
                cor_pulseira: '#F59E0B',
              },
            }),
          ],
          meta: { pagina: 1, limite: 250, total: 2, ultima_pagina: 1 },
        })
      )
    )
    const user = userEvent.setup()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })
    await screen.findByText(/Proposta selecionada: Suíte 101.*Pensão Completa/)

    await user.click(screen.getByRole('button', { name: /Meia Pensão/ }))

    expect(
      await screen.findByText(/Proposta selecionada: Suíte 101.*Meia Pensão/)
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('button', { name: /Meia Pensão/ })).getByText(
        'Selecionado ✓'
      )
    ).toBeInTheDocument()
    expect(selected_regime_buttons()).toHaveLength(1)
    expect(
      calls.some(c => c.get('regime_alimentacao_id') === REGIME_MEIA_PENSAO_ID)
    ).toBe(true)
  })

  it('does not re-pick the first regime after the operator changes the regime', async () => {
    track_availability()
    server.use(
      http.get(`${BASE_URL}/tarifarios`, () =>
        HttpResponse.json({
          data: [
            make_tarifario({ id: 't1' }),
            make_tarifario({
              id: 't2',
              regime_alimentacao_id: REGIME_MEIA_PENSAO_ID,
            }),
          ],
          meta: { pagina: 1, limite: 250, total: 2, ultima_pagina: 1 },
        })
      )
    )
    const user = userEvent.setup()
    render_fields({ quartoPreferido: QUARTO_PREFERIDO_101 })
    await screen.findByText(/Proposta selecionada: Suíte 101.*Pensão Completa/)
    await user.click(screen.getByRole('button', { name: /Meia Pensão/ }))
    await new Promise(r => setTimeout(r, 200))

    const selecionados = selected_regime_buttons()
    expect(selecionados).toHaveLength(1)
    expect(selecionados[0]).toHaveTextContent('Meia Pensão')
  })
})

function render_fields_with_session(
  policy: DiscountPolicySession = LIMIT_10_POLICY
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <AuthSessionProvider policy={policy}>
        <Harness />
      </AuthSessionProvider>
    </QueryClientProvider>
  )
}

describe('NovaReservaFormFields - pets e rótulo de crianças (spec 042)', () => {
  it('hides the pets field and shows the plain children label before the hotel config loads', async () => {
    server.use(
      http.get(`${BASE_URL}/hoteis/configuracao`, async () => {
        await new Promise(r => setTimeout(r, 200))
        return HttpResponse.json({
          aceita_pets: true,
          limite_idade_crianca_gratis: 7,
        })
      })
    )
    render_fields()

    expect(screen.queryByLabelText(/pets/i)).toBeNull()
    expect(screen.getByLabelText('Crianças')).toBeInTheDocument()
  })

  it('hides the pets field when the hotel does not accept pets', async () => {
    server.use(
      hotel_configuration_handler({
        aceita_pets: false,
        limite_idade_crianca_gratis: 7,
      })
    )
    render_fields()

    await screen.findByLabelText('Crianças (grátis até 7 anos)')
    expect(screen.queryByLabelText(/pets/i)).toBeNull()
  })

  it('shows the pets field when the hotel accepts pets', async () => {
    server.use(
      hotel_configuration_handler({
        aceita_pets: true,
        limite_idade_crianca_gratis: 7,
      })
    )
    render_fields()

    expect(await screen.findByLabelText('Pets (opcional)')).toBeInTheDocument()
  })

  it('shows the free age limit in the children label', async () => {
    server.use(hotel_configuration_handler({ limite_idade_crianca_gratis: 7 }))
    render_fields()

    expect(
      await screen.findByLabelText('Crianças (grátis até 7 anos)')
    ).toBeInTheDocument()
  })

  it('falls back to the plain label and hides pets when the config fails to load', async () => {
    server.use(
      http.get(`${BASE_URL}/hoteis/configuracao`, () =>
        HttpResponse.json({ message: 'Falha' }, { status: 500 })
      )
    )
    render_fields()

    await waitFor(() =>
      expect(screen.getByLabelText('Crianças')).toBeInTheDocument()
    )
    await new Promise(r => setTimeout(r, 100))
    expect(screen.getByLabelText('Crianças')).toBeInTheDocument()
    expect(screen.queryByLabelText(/pets/i)).toBeNull()
  })
})

async function choose_suite(
  user: ReturnType<typeof userEvent.setup>,
  nome = /Suíte 101/
) {
  await choose_regime(user)
  await user.click(await screen.findByRole('button', { name: nome }))
  await screen.findByRole('table')
}

function row_inputs() {
  return screen.getAllByLabelText(/^Desc\. \(%\)/)
}

describe('NovaReservaFormFields - grid de diárias e desconto geral (spec 042)', () => {
  it('shows the empty state with the general discount disabled before a suite is chosen', async () => {
    render_fields_with_session(MASTER_POLICY)

    expect(await screen.findByText(/nenhuma diária/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Desconto geral')).toBeDisabled()
  })

  it('renders the Diárias section after the suite list, with one row per night', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)

    await choose_suite(user)

    const acomodacao = screen.getByRole('heading', {
      name: 'Acomodação',
    })
    const dailyRates = screen.getByRole('heading', { name: 'Diárias' })
    expect(
      acomodacao.compareDocumentPosition(dailyRates) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    expect(within(rows[0]).getByText('Tarifa Fim de Ano')).toBeInTheDocument()
    expect(within(rows[0]).getByText('01/12/2026')).toBeInTheDocument()
    expect(within(rows[0]).getByText('02/12/2026')).toBeInTheDocument()
    expect(within(rows[0]).getAllByText('R$ 300,00')).not.toHaveLength(0)
  })

  it('keeps the suite list and the category gross value unchanged', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)

    await choose_suite(user)

    expect(
      screen.getByRole('button', { name: /Suíte 101/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Suíte 102/ })
    ).toBeInTheDocument()
    expect(screen.getAllByText('R$ 900,00').length).toBeGreaterThan(0)
  })

  it('moves the coupon field to after the grid', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)

    const grid = screen.getByRole('table')
    const coupon = screen.getByLabelText('Cupom de desconto')
    expect(
      grid.compareDocumentPosition(coupon) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('recomputes the net of a row when its discount is edited', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)

    const field = row_inputs()[1]
    await user.clear(field)
    await user.type(field, '10')

    const row = screen.getAllByRole('row')[2]
    expect(within(row).getByText('R$ 270,00')).toBeInTheDocument()
  })

  it('applies the general percentage to every row, overwriting earlier values', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)
    const first = row_inputs()[0]
    await user.clear(first)
    await user.type(first, '50')

    const general = screen.getByLabelText('Desconto geral')
    await user.clear(general)
    await user.type(general, '10')

    for (const field of row_inputs()) {
      expect(field).toHaveDisplayValue('10')
    }
  })

  it('shows the mean of the row discounts in the general field', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)
    const inputs = row_inputs()
    await user.clear(inputs[0])
    await user.type(inputs[0], '10')
    await user.clear(inputs[1])
    await user.type(inputs[1], '20')

    expect(screen.getByLabelText('Desconto geral')).toHaveDisplayValue('10')
  })

  it('distributes a general R$ discount proportionally across the rows', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)

    await user.click(screen.getByRole('button', { name: 'R$' }))
    const general = screen.getByLabelText('Desconto geral')
    await user.clear(general)
    await user.type(general, '90')

    for (const field of row_inputs()) {
      expect(field).toHaveDisplayValue('10')
    }
  })

  it('shows a validation error when the R$ discount is greater than the gross total', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)

    await user.click(screen.getByRole('button', { name: 'R$' }))
    const general = screen.getByLabelText('Desconto geral')
    await user.clear(general)
    await user.type(general, '900.01')

    expect(
      await screen.findByText(/excede|maior que o valor bruto/i)
    ).toBeInTheDocument()
  })

  it('resets the discounts when another suite (other tariff) is chosen', async () => {
    const user = userEvent.setup()
    render_fields_with_session(MASTER_POLICY)
    await choose_suite(user)
    const general = screen.getByLabelText('Desconto geral')
    await user.clear(general)
    await user.type(general, '10')

    await user.click(screen.getByRole('button', { name: /Suíte Standard/ }))
    await user.click(await screen.findByRole('button', { name: /Suíte 201/ }))

    await waitFor(() => {
      for (const field of row_inputs()) {
        expect(field).toHaveDisplayValue('0')
      }
    })
    expect(screen.getByLabelText('Desconto geral')).toHaveDisplayValue('0')
  })
})

describe('NovaReservaFormFields - limite de desconto e modal master (spec 042)', () => {
  async function type_in(
    user: ReturnType<typeof userEvent.setup>,
    field: HTMLElement,
    value: string
  ) {
    await user.clear(field)
    await user.type(field, value)
  }

  async function leave_discount_inputs(
    user: ReturnType<typeof userEvent.setup>
  ) {
    await user.click(screen.getByLabelText('Nome Completo *'))
  }

  it('opens the modal with limit and typed discount when focus leaves all discount inputs above the limit', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)

    await type_in(user, row_inputs()[0], '25')
    await leave_discount_inputs(user)

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/10%/)).toBeInTheDocument()
    expect(within(dialog).getByText(/25%/)).toBeInTheDocument()
  })

  it('does not open the modal while focus moves between row discount inputs', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)

    await type_in(user, row_inputs()[0], '25')
    await user.tab()

    expect(row_inputs()[1]).toHaveFocus()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not open the modal when focus moves from a row to the general discount', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)

    await type_in(user, row_inputs()[0], '25')
    await user.click(screen.getByLabelText('Desconto geral'))

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not open the modal for a discount exactly at the limit', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)

    await type_in(user, row_inputs()[0], '10')
    await leave_discount_inputs(user)

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the modal for a general percentage above the limit', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)

    await type_in(user, screen.getByLabelText('Desconto geral'), '25')
    await leave_discount_inputs(user)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('compares a general R$ discount by its effective percentage (R$ 90 = 10% allowed, R$ 150 opens the modal)', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)
    await user.click(screen.getByRole('button', { name: 'R$' }))

    await type_in(user, screen.getByLabelText('Desconto geral'), '90')
    await leave_discount_inputs(user)
    expect(screen.queryByRole('dialog')).toBeNull()

    await type_in(user, screen.getByLabelText('Desconto geral'), '150')
    await leave_discount_inputs(user)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('clamps the offending discounts to the limit when the modal is cancelled', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)
    await type_in(user, row_inputs()[0], '25')
    await leave_discount_inputs(user)

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(row_inputs()[0]).toHaveDisplayValue('10')
    expect(row_inputs()[1]).toHaveDisplayValue('0')
  })

  it('keeps the discount and closes the modal after the master password is accepted', async () => {
    const user = userEvent.setup()
    render_fields_with_session(LIMIT_10_POLICY)
    await choose_suite(user)
    await type_in(user, row_inputs()[0], '25')
    await leave_discount_inputs(user)
    await user.click(
      await screen.findByRole('combobox', { name: /usuário master/i })
    )
    await user.click(
      await screen.findByRole('option', { name: 'Maria Gerente' })
    )
    await user.type(screen.getByLabelText(/senha/i), VALID_MASTER_PASSWORD)

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(row_inputs()[0]).toHaveDisplayValue('25')
  })

  it.each([
    ['master', MASTER_POLICY],
    ['unlimited-permission', UNLIMITED_POLICY],
  ])('never opens the modal for a %s user', async (_label, policy) => {
    const user = userEvent.setup()
    render_fields_with_session(policy)
    await choose_suite(user)

    await type_in(user, row_inputs()[0], '90')
    await leave_discount_inputs(user)

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(row_inputs()[0]).toHaveDisplayValue('90')
  })
})

describe('NovaReservaFormFields - busca e vínculo de hóspede (RF01-RF05, CA01, CA03, CA04)', () => {
  const lupa = () =>
    screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })

  async function select_maria_in_dialog(
    user: ReturnType<typeof userEvent.setup>
  ) {
    await user.click(lupa())
    const dialog = await screen.findByRole('dialog', {
      name: /buscar hóspede/i,
    })
    await user.type(
      within(dialog).getByLabelText(/nome, telefone, cpf ou e-mail/i),
      'maria'
    )
    await user.click(
      await within(dialog).findByRole('button', { name: /selecionar/i })
    )
  }

  it('renders the magnifier button next to "Nome Completo" (CA01)', () => {
    render_fields()

    expect(lupa()).toBeInTheDocument()
  })

  it('opens the "Buscar hóspede" dialog from the magnifier (CA01)', async () => {
    const user = userEvent.setup()
    render_fields()

    await user.click(lupa())

    expect(
      await screen.findByRole('dialog', { name: /buscar hóspede/i })
    ).toBeInTheDocument()
  })

  it('fills name, masked phone and e-mail and shows the linked indicator after selecting (CA03)', async () => {
    const user = userEvent.setup()
    render_fields()

    await select_maria_in_dialog(user)

    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('Maria Silva')
    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
      '(11) 99999-0001'
    )
    expect(screen.getByLabelText('E-mail')).toHaveValue('maria@example.com')
    expect(
      screen.getByText(/cadastro vinculado: maria silva/i)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', { name: /buscar hóspede/i })
    ).not.toBeInTheDocument()
  })

  it('removes the indicator and keeps the fields on "Desvincular" (CA03)', async () => {
    const user = userEvent.setup()
    render_fields()
    await select_maria_in_dialog(user)

    await user.click(screen.getByRole('button', { name: /desvincular/i }))

    expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('Maria Silva')
  })

  it('shows the phone spinner and autofills when 11 digits of a single guest are typed (CA04)', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get(`${BASE_URL}/guests/lookup`, async ({ request }) => {
        await gate
        const telefone = new URL(request.url).searchParams.get('telefone')
        return telefone === LOOKUP_SINGLE_PHONE
          ? HttpResponse.json({
              guest: {
                id: 'guest-1',
                nome_completo: 'Maria Silva',
                tipo_documento: 'cpf',
                numero_documento: '52998224725',
                data_nascimento: null,
                nacionalidade: null,
                sexo: null,
                profissao: null,
                telefone: '11999990001',
                email: 'maria@example.com',
                endereco: null,
                created_at: '2026-11-01T12:00:00.000Z',
                updated_at: '2026-11-01T12:00:00.000Z',
              },
              ambiguous: false,
            })
          : HttpResponse.json({ guest: null, ambiguous: false })
      })
    )
    const user = userEvent.setup()
    render_fields()

    await user.type(
      screen.getByLabelText('Celular / WhatsApp *'),
      '11999990001'
    )

    expect(
      await screen.findByRole('status', { name: 'Buscando hóspede' })
    ).toBeInTheDocument()
    release()
    expect(
      await screen.findByText(/cadastro vinculado: maria silva/i)
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('Maria Silva')
    expect(screen.getByLabelText('E-mail')).toHaveValue('maria@example.com')
    expect(
      screen.queryByRole('status', { name: 'Buscando hóspede' })
    ).not.toBeInTheDocument()
  })

  it('does not change the fields for a phone without match (CA05)', async () => {
    const user = userEvent.setup()
    render_fields()
    await user.type(screen.getByLabelText('Nome Completo *'), 'Digitado')

    await user.type(
      screen.getByLabelText('Celular / WhatsApp *'),
      '11911112222'
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('status', { name: 'Buscando hóspede' })
      ).not.toBeInTheDocument()
    )
    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('Digitado')
    expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
  })

  it('never links a guest of another hotel by phone (tenancy)', async () => {
    const user = userEvent.setup()
    render_fields()

    await user.type(
      screen.getByLabelText('Celular / WhatsApp *'),
      '11977776666'
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('status', { name: 'Buscando hóspede' })
      ).not.toBeInTheDocument()
    )
    expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('')
  })
})
