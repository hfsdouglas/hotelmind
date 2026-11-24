import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MENSAGEM_CONFLITO_SUITE,
  ORCAMENTO_CONFLITO_ID,
  orcamento_conflito_fixture,
  orcamento_pendente_fixture,
} from '@/mocks/orcamentos/orcamentos_handlers'
import { QUARTO_101_ID } from '@/mocks/quartos/quartos_handlers'
import { server } from '@/mocks/server'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { ModalConverterOrcamento } from './modal_converter_orcamento'

const BASE_URL = 'http://localhost:3000'

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

function renderizar(orcamento = orcamento_pendente_fixture) {
  const onOpenChange = vi.fn()
  const view = render_with_providers(
    <ModalConverterOrcamento
      orcamento={orcamento}
      open
      onOpenChange={onOpenChange}
    />
  )
  return { ...view, onOpenChange }
}

async function escolher_suite(identificacao: string) {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('combobox', { name: /Suíte/ }))
  await user.click(
    await screen.findByRole('option', {
      name: new RegExp(`^${identificacao} `),
    })
  )
  return user
}

function botao_confirmar() {
  return screen.getByRole('button', { name: 'Confirmar conversão' })
}

describe('ModalConverterOrcamento', () => {
  describe('resumo e seleção de suíte', () => {
    it('exibe o título e o resumo do orçamento', async () => {
      renderizar()

      expect(
        await screen.findByText('Converter orçamento em reserva')
      ).toBeInTheDocument()
      expect(screen.getByText('Renata Vasconcellos')).toBeInTheDocument()
      expect(screen.getByText('(11) 99999-0000')).toBeInTheDocument()
      expect(screen.getByText('renata@example.com')).toBeInTheDocument()
      expect(screen.getByText('01/12/2026')).toBeInTheDocument()
      expect(screen.getByText('04/12/2026')).toBeInTheDocument()
      expect(screen.getByText(/3 noites/)).toBeInTheDocument()
      expect(screen.getByText(/2 adultos/)).toBeInTheDocument()
      expect(screen.getByText(/1 criança/)).toBeInTheDocument()
      expect(screen.getByText(/1 pet/)).toBeInTheDocument()
      expect(screen.getByText('Pensão Completa')).toBeInTheDocument()
      expect(screen.getByText('Suíte Luxo')).toBeInTheDocument()
      expect(screen.getByText('R$ 1.500,00')).toBeInTheDocument()
    })

    it('lista apenas as suítes 101 e 102 da categoria do orçamento', async () => {
      renderizar()
      const user = userEvent.setup()

      await user.click(await screen.findByRole('combobox', { name: /Suíte/ }))

      const opcoes = await screen.findAllByRole('option')
      expect(opcoes.map(o => o.textContent)).toEqual([
        '101 (3 hóspedes)',
        '102 (4 hóspedes)',
      ])
    })

    it('mantém "Confirmar conversão" desabilitado até escolher uma suíte', async () => {
      renderizar()

      await screen.findByRole('combobox', { name: /Suíte/ })
      expect(botao_confirmar()).toBeDisabled()

      await escolher_suite('101')

      expect(botao_confirmar()).toBeEnabled()
    })

    it('exibe skeleton com role status enquanto carrega as suítes', async () => {
      server.use(
        http.get(`${BASE_URL}/reservas/disponibilidade`, async () => {
          await delay(200)
          return HttpResponse.json([])
        })
      )

      renderizar()

      expect(await screen.findByRole('status')).toBeInTheDocument()
    })

    it('exibe mensagem e mantém confirmar desabilitado quando não há suíte disponível', async () => {
      server.use(
        http.get(`${BASE_URL}/reservas/disponibilidade`, () =>
          HttpResponse.json([])
        )
      )

      renderizar()

      expect(
        await screen.findByText(
          'Nenhuma suíte disponível desta categoria para o período.'
        )
      ).toBeInTheDocument()
      expect(botao_confirmar()).toBeDisabled()
    })

    it('exibe mensagem de erro quando a disponibilidade falha', async () => {
      server.use(
        http.get(`${BASE_URL}/reservas/disponibilidade`, () =>
          HttpResponse.json({ message: 'erro' }, { status: 500 })
        )
      )

      renderizar()

      expect(
        await screen.findByText(
          'Não foi possível carregar as suítes disponíveis.'
        )
      ).toBeInTheDocument()
    })

    it('fecha o modal ao clicar em Cancelar', async () => {
      const { onOpenChange } = renderizar()
      const user = userEvent.setup()

      await user.click(await screen.findByRole('button', { name: 'Cancelar' }))

      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  describe('confirmação com sucesso', () => {
    it('envia { quarto_id }, exibe toast de sucesso e fecha o modal', async () => {
      let corpo: unknown
      server.use(
        http.post(
          `${BASE_URL}/orcamentos/:id/converter`,
          async ({ request }) => {
            corpo = await request.json()
            return HttpResponse.json(
              {
                id: 'res-42',
                codigo: 'RES-0042',
                orcamento_id: orcamento_pendente_fixture.id,
              },
              { status: 201 }
            )
          }
        )
      )
      const { onOpenChange } = renderizar()
      const user = await escolher_suite('101')

      await user.click(botao_confirmar())

      await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
      expect(corpo).toEqual({ quarto_id: QUARTO_101_ID })
      expect(toast.success).toHaveBeenCalledWith(
        'Reserva RES-0042 criada a partir do orçamento.'
      )
    })

    it('desabilita o botão enquanto a requisição está pendente', async () => {
      server.use(
        http.post(`${BASE_URL}/orcamentos/:id/converter`, async () => {
          await delay(300)
          return HttpResponse.json({ codigo: 'RES-0042' }, { status: 201 })
        })
      )
      renderizar()
      const user = await escolher_suite('101')

      await user.click(botao_confirmar())

      expect(botao_confirmar()).toBeDisabled()
    })
  })

  describe('erros da conversão', () => {
    it('409 com alternativas: toast de erro, modal aberto, seleção limpa e suítes recarregadas', async () => {
      let consultas = 0
      server.use(
        http.get(`${BASE_URL}/reservas/disponibilidade`, () => {
          consultas += 1
          return HttpResponse.json([
            {
              quarto_id: QUARTO_101_ID,
              identificacao: '101',
              categoria_id: 'cat-luxo',
              categoria_nome: 'Suíte Luxo',
              limite_hospedes: 3,
              valor_total: '900.00',
            },
          ])
        })
      )
      const { onOpenChange } = renderizar(orcamento_conflito_fixture)
      expect(orcamento_conflito_fixture.id).toBe(ORCAMENTO_CONFLITO_ID)
      const user = await escolher_suite('101')
      await waitFor(() => expect(consultas).toBe(1))

      await user.click(botao_confirmar())

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(MENSAGEM_CONFLITO_SUITE)
      )
      await waitFor(() => expect(consultas).toBeGreaterThanOrEqual(2))
      expect(onOpenChange).not.toHaveBeenCalledWith(false)
      expect(botao_confirmar()).toBeDisabled()
    })

    it('409 sem alternativas: toast de erro e fecha o modal', async () => {
      server.use(
        http.post(`${BASE_URL}/orcamentos/:id/converter`, () =>
          HttpResponse.json(
            {
              message:
                'Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.',
            },
            { status: 409 }
          )
        )
      )
      const { onOpenChange } = renderizar()
      const user = await escolher_suite('101')

      await user.click(botao_confirmar())

      await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
      expect(toast.error).toHaveBeenCalledWith(
        'Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.'
      )
    })

    it('400: toast com a mensagem do servidor e modal permanece aberto', async () => {
      server.use(
        http.post(`${BASE_URL}/orcamentos/:id/converter`, () =>
          HttpResponse.json(
            { message: 'A suíte selecionada está inativa.' },
            { status: 400 }
          )
        )
      )
      const { onOpenChange } = renderizar()
      const user = await escolher_suite('101')

      await user.click(botao_confirmar())

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          'A suíte selecionada está inativa.'
        )
      )
      expect(onOpenChange).not.toHaveBeenCalledWith(false)
    })
  })
})
