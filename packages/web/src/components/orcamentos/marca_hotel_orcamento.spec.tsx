import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCarregamentoImagem } from '@/hooks/use_carregamento_imagem'
import { MarcaHotelOrcamento } from './marca_hotel_orcamento'

vi.mock('@/hooks/use_carregamento_imagem', () => ({
  useCarregamentoImagem: vi.fn(),
}))

const LOGO = 'data:image/png;base64,AAAA'

describe('MarcaHotelOrcamento', () => {
  beforeEach(() => {
    vi.mocked(useCarregamentoImagem).mockReturnValue('carregada')
  })

  it.each([
    'cabecalho',
    'rodape',
  ] as const)('shows the hotel logo with the hotel name as alt in the %s', variante => {
    render(
      <MarcaHotelOrcamento
        logoSrc={LOGO}
        nomeHotel="Hotel Aurora"
        variante={variante}
      />
    )

    expect(screen.getByRole('img', { name: 'Hotel Aurora' })).toHaveAttribute(
      'src',
      LOGO
    )
    expect(screen.queryByTestId('marca-hotel-icone-padrao')).toBeNull()
  })

  it('keeps showing the logo while it is still loading', () => {
    vi.mocked(useCarregamentoImagem).mockReturnValue('carregando')

    render(
      <MarcaHotelOrcamento
        logoSrc={LOGO}
        nomeHotel="Hotel Aurora"
        variante="cabecalho"
      />
    )

    expect(
      screen.getByRole('img', { name: 'Hotel Aurora' })
    ).toBeInTheDocument()
    expect(screen.queryByTestId('marca-hotel-icone-padrao')).toBeNull()
  })

  it.each([
    'cabecalho',
    'rodape',
  ] as const)('falls back to the default icon in the %s when the image fails', variante => {
    vi.mocked(useCarregamentoImagem).mockReturnValue('falhou')

    render(
      <MarcaHotelOrcamento
        logoSrc={LOGO}
        nomeHotel="Hotel Aurora"
        variante={variante}
      />
    )

    expect(screen.getByTestId('marca-hotel-icone-padrao')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it.each([
    null,
    '   ',
    '',
  ])('shows the default icon when logoSrc is %j', logo => {
    vi.mocked(useCarregamentoImagem).mockReturnValue('ausente')

    render(
      <MarcaHotelOrcamento
        logoSrc={logo}
        nomeHotel="Hotel Aurora"
        variante="rodape"
      />
    )

    expect(screen.getByTestId('marca-hotel-icone-padrao')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
  })
})
