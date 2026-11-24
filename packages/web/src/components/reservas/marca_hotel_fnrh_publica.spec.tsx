import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stub_image_failed } from '@/tests/utils/stub_image_failed'
import { stub_image_loaded } from '@/tests/utils/stub_image_loaded'
import { MarcaHotelFnrhPublica } from './marca_hotel_fnrh_publica'

const LOGO = 'data:image/png;base64,iVBORw0KGgo='

describe('MarcaHotelFnrhPublica', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mostra o logo do hotel depois de carregado', async () => {
    stub_image_loaded()

    render(
      <MarcaHotelFnrhPublica hotel_nome="Hotel Ametista" logo_src={LOGO} />
    )

    const img = await screen.findByRole('img', { name: 'Hotel Ametista' })
    expect(img).toHaveAttribute('src', LOGO)
    expect(screen.getByTestId('fnrh-logo-hotel')).toBe(img)
    expect(screen.queryByTestId('fnrh-icone-hotel')).not.toBeInTheDocument()
  })

  it('mostra o ícone padrão quando não há logo', () => {
    render(
      <MarcaHotelFnrhPublica hotel_nome="Hotel Ametista" logo_src={null} />
    )

    expect(screen.getByTestId('fnrh-icone-hotel')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('mostra o ícone padrão e nenhuma imagem quebrada quando o logo falha', async () => {
    stub_image_failed()

    render(
      <MarcaHotelFnrhPublica hotel_nome="Hotel Ametista" logo_src={LOGO} />
    )

    await waitFor(() =>
      expect(screen.getByTestId('fnrh-icone-hotel')).toBeInTheDocument()
    )
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByTestId('fnrh-logo-hotel')).not.toBeInTheDocument()
  })

  it('mostra o ícone padrão enquanto o logo carrega', () => {
    class PendingImage extends EventTarget {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      src = ''
    }
    vi.stubGlobal('Image', PendingImage)

    render(
      <MarcaHotelFnrhPublica hotel_nome="Hotel Ametista" logo_src={LOGO} />
    )

    expect(screen.getByTestId('fnrh-icone-hotel')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
