import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { OrcamentosPage } from './index'

function renderizar_lista() {
  return render_with_providers(<OrcamentosPage />, {
    route: '/reservas/orcamentos',
    path: '/reservas/orcamentos',
  })
}

async function linha_de(nome_lead: string) {
  return within(await screen.findByRole('row', { name: new RegExp(nome_lead) }))
}

describe('Lista de orçamentos: conversão em reserva', () => {
  it.each([
    ['pendente', 'Renata Vasconcellos'],
    ['aprovado', 'Bruno Albuquerque'],
    ['cancelado', 'Carla Menezes'],
    ['aprovado com reserva', 'Diego Tavares'],
  ])('não oferece "Converter em reserva" no orçamento %s', async (_status, lead) => {
    renderizar_lista()

    const linha = await linha_de(lead)

    expect(
      linha.queryByRole('button', { name: 'Converter em reserva' })
    ).not.toBeInTheDocument()
  })

  it('mantém editar e excluir nas linhas pendentes', async () => {
    renderizar_lista()

    const pendente = await linha_de('Renata Vasconcellos')

    expect(
      pendente.getByRole('link', { name: 'Editar orçamento' })
    ).toBeInTheDocument()
    expect(
      pendente.getByRole('button', { name: 'Excluir orçamento' })
    ).toBeInTheDocument()
  })

  it('orçamento aprovado sem reserva vinculada mantém editar e excluir', async () => {
    renderizar_lista()

    const aprovado = await linha_de('Bruno Albuquerque')

    expect(
      aprovado.getByRole('link', { name: 'Editar orçamento' })
    ).toBeInTheDocument()
    expect(
      aprovado.getByRole('button', { name: 'Excluir orçamento' })
    ).toBeInTheDocument()
  })

  it('orçamento convertido mostra status, reserva vinculada e não oferece converter, editar nem excluir', async () => {
    renderizar_lista()

    const convertido = await linha_de('Diego Tavares')

    expect(convertido.getByText('Aprovado')).toBeInTheDocument()
    expect(convertido.getByText('Reserva RES-0001')).toBeInTheDocument()
    expect(
      convertido.queryByRole('button', { name: 'Converter em reserva' })
    ).not.toBeInTheDocument()
    expect(
      convertido.queryByRole('link', { name: 'Editar orçamento' })
    ).not.toBeInTheDocument()
    expect(
      convertido.queryByRole('button', { name: 'Excluir orçamento' })
    ).not.toBeInTheDocument()
  })
})
