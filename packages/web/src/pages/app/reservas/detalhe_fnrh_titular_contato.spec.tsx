import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reservasService } from '@/api/reservas.service'
import { DetalheReservaPage } from './[id]/index'

vi.mock('@/api/reservas.service', () => ({
  reservasService: {
    get: vi.fn(),
    changeStatus: vi.fn(),
    salvarFichaHospede: vi.fn(),
    regenerarLinkFnrh: vi.fn(),
    desativarLinkFnrh: vi.fn(),
  },
}))

const makeReserva = (hospede_over: Record<string, unknown> = {}) => ({
  id: 'res-42',
  hotel_id: 'h1',
  codigo: 'RES-042',
  titular_nome: 'Fernanda Montenegro',
  titular_telefone: '21999990000',
  titular_email: 'fernanda@globo.com',
  quarto_id: 'q1',
  regime_alimentacao_id: 'reg1',
  parceiro_comercial_id: null,
  check_in: '2026-12-01',
  check_out: '2026-12-03',
  quantidade_adultos: 1,
  quantidade_criancas: 0,
  valor_total: '900.00',
  detalhamento_diarias: [
    {
      data: '2026-12-01',
      tarifario_id: 't1',
      tarifario_nome: 'Tarifa Feriado',
      valor_diaria: '450.00',
    },
    {
      data: '2026-12-02',
      tarifario_id: 't1',
      tarifario_nome: 'Tarifa Feriado',
      valor_diaria: '450.00',
    },
  ],
  status: 'a_confirmar',
  token_fnrh_ativo: true,
  fnrh_enviada_em: null,
  fichas_preenchidas: 0,
  total_hospedes: 1,
  observacoes: null,
  quarto: {
    id: 'q1',
    identificacao: '302',
    categoria_nome: 'Luxo Especial',
  },
  regime_alimentacao: {
    id: 'reg1',
    titulo: 'Pensão Completa',
    cor_pulseira: '#10b981',
  },
  hospedes: [
    {
      id: 'hosp-1',
      posicao: 1,
      ficha_status: 'pendente',
      preenchido_por: null,
      preenchido_em: null,
      nome_completo: 'Fernanda Montenegro',
      nacionalidade: 'Brasileira',
      data_nascimento: null,
      sexo: null,
      profissao: null,
      tipo_documento: null,
      numero_documento: null,
      logradouro: null,
      numero_endereco: null,
      complemento: null,
      bairro: null,
      cidade: null,
      estado: null,
      cep: null,
      pais_residencia: null,
      telefone: null,
      email: null,
      motivo_viagem: null,
      meio_transporte: null,
      responsavel_posicao: null,
      ...hospede_over,
    },
  ],
  criado_em: '2026-11-01',
  atualizado_em: '2026-11-01',
})

async function abrirFichaDoTitular(hospede_over: Record<string, unknown> = {}) {
  vi.mocked(reservasService.get).mockResolvedValue(
    makeReserva(hospede_over) as never
  )
  const user = userEvent.setup()
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/reservas/res-42']}>
        <Routes>
          <Route path="/reservas/:id" element={<DetalheReservaPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  await user.click(await screen.findByText('Editar Ficha'))
  await screen.findByRole('dialog', { name: 'Ficha FNRH - Hóspede Titular' })
}

describe('Detalhe da reserva: ficha FNRH do titular usa o contato da reserva', () => {
  beforeEach(() => vi.clearAllMocks())

  it('preenche celular e e-mail da ficha com os da reserva quando o hospede nao os tem', async () => {
    await abrirFichaDoTitular()

    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
      '(21) 99999-0000'
    )
    expect(screen.getByLabelText('E-mail *')).toHaveValue('fernanda@globo.com')
  })

  it('mantem o contato ja gravado na ficha do hospede', async () => {
    await abrirFichaDoTitular({
      telefone: '(11) 98888-7777',
      email: 'ficha@x.com',
    })

    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
      '(11) 98888-7777'
    )
    expect(screen.getByLabelText('E-mail *')).toHaveValue('ficha@x.com')
  })
})
