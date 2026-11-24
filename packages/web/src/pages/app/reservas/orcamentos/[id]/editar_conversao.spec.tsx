import type { Orcamento } from '@hotelmind/contracts'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  orcamento_aprovado_fixture,
  orcamento_cancelado_fixture,
  orcamento_convertido_fixture,
  orcamento_pendente_fixture,
} from '@/mocks/orcamentos/orcamentos_handlers'
import { server } from '@/mocks/server'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { EditarOrcamentoPage } from './editar'

// Design: ao salvar com situação "Aprovado" (vindo de pendente), a página
// primeiro grava os demais campos via PUT mantendo a situação atual e, em
// seguida, abre o modal de escolha de suíte (POST /orcamentos/:id/converter).
// "aprovado" nunca é enviado no PUT.

const BASE_URL = 'http://localhost:3000'
const ID = orcamento_pendente_fixture.id

interface Chamadas {
  puts: Record<string, unknown>[]
  conversoes: Record<string, unknown>[]
}

function preparar_servidor(carregado: Orcamento = orcamento_pendente_fixture) {
  const chamadas: Chamadas = { puts: [], conversoes: [] }
  server.use(
    http.get(`${BASE_URL}/comercial/parceiros`, () =>
      HttpResponse.json({
        data: [],
        meta: { pagina: 1, limite: 250, total: 0, ultima_pagina: 1 },
      })
    ),
    http.get(`${BASE_URL}/orcamentos/:id`, () =>
      HttpResponse.json(
        chamadas.conversoes.length > 0
          ? orcamento_convertido_fixture
          : carregado
      )
    ),
    http.put(`${BASE_URL}/orcamentos/:id`, async ({ request }) => {
      chamadas.puts.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(orcamento_pendente_fixture)
    }),
    http.post(`${BASE_URL}/orcamentos/:id/converter`, async ({ request }) => {
      chamadas.conversoes.push(
        (await request.json()) as Record<string, unknown>
      )
      return HttpResponse.json(
        { id: 'res-42', codigo: 'RES-0042' },
        { status: 201 }
      )
    })
  )
  return chamadas
}

function renderizar_edicao(id: string = ID) {
  return render_with_providers(<EditarOrcamentoPage />, {
    route: `/reservas/orcamentos/${id}/editar`,
    path: '/reservas/orcamentos/:id/editar',
  })
}

async function escolher_situacao(
  user: ReturnType<typeof userEvent.setup>,
  nome: string
) {
  const campo = (await screen.findByText('Situação do Orçamento *')).closest(
    'div'
  ) as HTMLElement
  await user.click(within(campo).getByRole('combobox'))
  await user.click(await screen.findByRole('option', { name: nome }))
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('Edição de orçamento: aprovar converte em reserva', () => {
  it('ao salvar com "Aprovado" grava os campos com a situação atual e abre o modal de conversão', async () => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    renderizar_edicao()

    await escolher_situacao(user, 'Aprovado')
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByText('Converter orçamento em reserva')
    ).toBeInTheDocument()
    expect(chamadas.puts).toHaveLength(1)
    expect(chamadas.puts[0].status).toBe('pendente')
    expect(chamadas.conversoes).toHaveLength(0)
  })

  it('nunca envia status aprovado no PUT', async () => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    renderizar_edicao()

    await escolher_situacao(user, 'Aprovado')
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))
    await screen.findByText('Converter orçamento em reserva')

    expect(chamadas.puts.map(p => p.status)).not.toContain('aprovado')
  })

  it('confirmar a conversão cria a reserva com a suíte escolhida e volta para a lista (orçamento convertido fica bloqueado)', async () => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    render_with_providers(<EditarOrcamentoPage />, {
      route: `/reservas/orcamentos/${ID}/editar`,
      path: '/reservas/orcamentos/:id/editar',
    })

    await escolher_situacao(user, 'Aprovado')
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))
    await user.click(await screen.findByRole('combobox', { name: /Suíte/ }))
    await user.click(await screen.findByRole('option', { name: /^101 / }))
    await user.click(
      screen.getByRole('button', { name: 'Confirmar conversão' })
    )

    await waitFor(() => expect(chamadas.conversoes).toHaveLength(1))
    expect(chamadas.conversoes[0]).toEqual({
      quarto_id: '00000000-0000-4000-8000-000000000101',
    })
    expect(toast.success).toHaveBeenCalledWith(
      'Reserva RES-0042 criada a partir do orçamento.'
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Orçamentos convertidos não podem ser editados.'
      )
    )
  })

  it('cancelar o modal não converte e não envia aprovado', async () => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    renderizar_edicao()

    await escolher_situacao(user, 'Aprovado')
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))
    await screen.findByText('Converter orçamento em reserva')
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() =>
      expect(
        screen.queryByText('Converter orçamento em reserva')
      ).not.toBeInTheDocument()
    )
    expect(chamadas.conversoes).toHaveLength(0)
    expect(chamadas.puts.map(p => p.status)).not.toContain('aprovado')
  })

  it('salvar sem mudar a situação não abre o modal', async () => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    renderizar_edicao()

    await user.click(await screen.findByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(chamadas.puts).toHaveLength(1))
    expect(chamadas.puts[0].status).toBe('pendente')
    expect(
      screen.queryByText('Converter orçamento em reserva')
    ).not.toBeInTheDocument()
  })

  it.each([
    ['Cancelado', 'cancelado'],
    ['Expirado', 'expirado'],
  ])('salvar com "%s" envia o status e não abre o modal', async (nome, status) => {
    const chamadas = preparar_servidor()
    const user = userEvent.setup()
    renderizar_edicao()

    await escolher_situacao(user, nome)
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(chamadas.puts).toHaveLength(1))
    expect(chamadas.puts[0].status).toBe(status)
    expect(
      screen.queryByText('Converter orçamento em reserva')
    ).not.toBeInTheDocument()
    expect(chamadas.conversoes).toHaveLength(0)
  })

  it('orçamento legado aprovado salvo sem mudar a situação não envia status e não abre o modal', async () => {
    const chamadas = preparar_servidor(orcamento_aprovado_fixture)
    const user = userEvent.setup()
    renderizar_edicao(orcamento_aprovado_fixture.id)

    await user.click(await screen.findByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(chamadas.puts).toHaveLength(1))
    expect('status' in chamadas.puts[0]).toBe(false)
    expect(
      screen.queryByText('Converter orçamento em reserva')
    ).not.toBeInTheDocument()
    expect(chamadas.conversoes).toHaveLength(0)
  })

  it.each([
    ['cancelado', orcamento_cancelado_fixture],
    [
      'expirado',
      { ...orcamento_pendente_fixture, status: 'expirado' as const },
    ],
  ])('orçamento %s não pode ser aprovado: erro no campo, sem PUT e sem modal', async (_nome, fixture) => {
    const chamadas = preparar_servidor(fixture)
    const user = userEvent.setup()
    renderizar_edicao(fixture.id)

    await escolher_situacao(user, 'Aprovado')
    await user.click(await screen.findByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByText(
        'Somente orçamentos pendentes podem ser aprovados.'
      )
    ).toBeInTheDocument()
    expect(chamadas.puts).toHaveLength(0)
    expect(
      screen.queryByText('Converter orçamento em reserva')
    ).not.toBeInTheDocument()
    expect(chamadas.conversoes).toHaveLength(0)
  })
})
