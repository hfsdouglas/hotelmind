import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CNPJ_FOUND,
  CNPJ_INVALID,
  CNPJ_NOT_FOUND,
  CNPJ_PARTIAL,
  CNPJ_UNAVAILABLE,
  cnpj_found_fixture,
  cnpj_lookup_requests,
  cnpj_partial_fixture,
  reset_cnpj_lookup_requests,
} from '@/mocks/cnpjs/cnpjs_handlers'
import { renderSecao } from '@/tests/utils/render_secao_hotel_configuracao'
import { SecaoDadosCadastrais } from './secao_dados_cadastrais'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const render = (o = {}) =>
  renderSecao(f => <SecaoDadosCadastrais form={f} />, o)

describe('SecaoDadosCadastrais', () => {
  it('mostra os dados cadastrais atuais do hotel', () => {
    render()

    expect(screen.getByLabelText(/nome corporativo/i)).toHaveValue(
      'Hotel Central SA'
    )
    expect(screen.getByLabelText(/nome fantasia/i)).toHaveValue('Hotel Central')
    expect(screen.getByLabelText(/razão social/i)).toHaveValue(
      'Hotel Central LTDA'
    )
    expect(screen.getByLabelText(/cnpj/i)).toHaveValue('12.345.678/0001-90')
    expect(screen.getByLabelText(/e-mail comercial/i)).toHaveValue(
      'contato@hotelcentral.com.br'
    )
    expect(screen.getByLabelText(/telefone comercial/i)).toHaveValue(
      '1133334444'
    )
  })

  it('atualiza o nome fantasia no formulário ao digitar', async () => {
    const { getValues } = render()
    const input = screen.getByLabelText(/nome fantasia/i)

    await userEvent.clear(input)
    await userEvent.type(input, 'Novo Nome')

    expect(getValues().nome_fantasia).toBe('Novo Nome')
  })

  it('grava null em celular e website quando os campos são limpos', async () => {
    const { getValues } = render({
      celular: '11988887777',
      website: 'https://hotel.com',
    })

    await userEvent.clear(screen.getByLabelText(/celular/i))
    await userEvent.clear(screen.getByLabelText(/website/i))

    expect(getValues().celular).toBeNull()
    expect(getValues().website).toBeNull()
  })

  it('permite trocar a categoria do estabelecimento', async () => {
    const { getValues } = render({ categoria: 'HOTEL' })

    await userEvent.click(
      screen.getByRole('combobox', { name: /categoria do estabelecimento/i })
    )
    await userEvent.click(
      await screen.findByRole('option', { name: 'Pousada' })
    )

    expect(getValues().categoria).toBe('POUSADA')
  })

  it('converte a classificação de estrelas selecionada para número', async () => {
    const { getValues } = render({ classificacao_estrelas: 3 })

    await userEvent.click(
      screen.getByRole('combobox', { name: /classificação de estrelas/i })
    )
    await userEvent.click(
      await screen.findByRole('option', { name: '5 Estrelas' })
    )

    expect(getValues().classificacao_estrelas).toBe(5)
  })

  describe('consulta de CNPJ', () => {
    beforeEach(() => {
      vi.clearAllMocks()
      reset_cnpj_lookup_requests()
    })

    const cnpj_input = () => screen.getByLabelText(/cnpj/i)

    async function digitar_cnpj(cnpj: string) {
      await userEvent.clear(cnpj_input())
      await userEvent.type(cnpj_input(), cnpj)
    }

    it('não consulta ao abrir com o CNPJ salvo (RF06)', () => {
      render()

      expect(cnpj_lookup_requests).toHaveLength(0)
    })

    it('preenche razão social, nome fantasia, e-mail e telefone ao digitar o CNPJ completo (CA09)', async () => {
      const { getValues } = render()

      await digitar_cnpj(CNPJ_FOUND)

      await waitFor(() =>
        expect(screen.getByLabelText(/razão social/i)).toHaveValue(
          cnpj_found_fixture.razao_social
        )
      )
      expect(screen.getByLabelText(/nome fantasia/i)).toHaveValue(
        cnpj_found_fixture.nome_fantasia
      )
      expect(screen.getByLabelText(/e-mail comercial/i)).toHaveValue(
        cnpj_found_fixture.email
      )
      expect(screen.getByLabelText(/telefone comercial/i)).toHaveValue(
        cnpj_found_fixture.telefone
      )
      expect(cnpj_input()).toHaveValue('19.131.243/0001-97')
      expect(getValues()).toMatchObject({
        cnpj: CNPJ_FOUND,
        razao_social: cnpj_found_fixture.razao_social,
        nome_fantasia: cnpj_found_fixture.nome_fantasia,
        email_comercial: cnpj_found_fixture.email,
        telefone_comercial: cnpj_found_fixture.telefone,
      })
      expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
    })

    it('não altera nome do hotel, celular nem website (fora do escopo)', async () => {
      const { getValues } = render({
        celular: '11988887777',
        website: 'https://hotel.com',
      })

      await digitar_cnpj(CNPJ_FOUND)
      await waitFor(() =>
        expect(getValues().razao_social).toBe(cnpj_found_fixture.razao_social)
      )

      expect(getValues()).toMatchObject({
        nome_hotel: 'Hotel Central SA',
        celular: '11988887777',
        website: 'https://hotel.com',
      })
    })

    it('mantém os campos cujo retorno é null (RF07)', async () => {
      const { getValues } = render()

      await digitar_cnpj(CNPJ_PARTIAL)

      await waitFor(() =>
        expect(getValues().razao_social).toBe(cnpj_partial_fixture.razao_social)
      )
      expect(getValues()).toMatchObject({
        nome_fantasia: 'Hotel Central',
        email_comercial: 'contato@hotelcentral.com.br',
        telefone_comercial: '1133334444',
      })
    })

    it.each([
      [
        '404',
        CNPJ_NOT_FOUND,
        'warning',
        'CNPJ não encontrado. Preencha os dados manualmente.',
      ],
      ['400', CNPJ_INVALID, 'warning', 'CNPJ inválido.'],
      [
        '503',
        CNPJ_UNAVAILABLE,
        'error',
        'Serviço de consulta de CNPJ indisponível no momento',
      ],
    ] as const)('em %s mostra o toast e deixa os campos como estão (CA12)', async (_status, cnpj, kind, message) => {
      const { getValues } = render()

      await digitar_cnpj(cnpj)

      await waitFor(() => expect(toast[kind]).toHaveBeenCalledWith(message))
      expect(getValues()).toMatchObject({
        cnpj,
        razao_social: 'Hotel Central LTDA',
        nome_fantasia: 'Hotel Central',
        email_comercial: 'contato@hotelcentral.com.br',
        telefone_comercial: '1133334444',
      })
      expect(cnpj_input()).toBeEnabled()
    })
  })
})
