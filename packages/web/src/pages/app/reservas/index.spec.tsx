import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { ReservasPage } from './index'

const PERIODO_ABERTO = '/reservas?check_in_de=&check_in_ate='

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

function renderizar(entry = '/reservas') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}>
        <ReservasPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

function search_atual() {
  return new URLSearchParams(
    screen.getByTestId('location-search').textContent ?? ''
  )
}

function campo_de() {
  return screen.getByRole('textbox', { name: 'Check-in de' })
}

function campo_ate() {
  return screen.getByRole('textbox', { name: 'Check-in até' })
}

async function digitar_data(campo: HTMLElement, ddmmaaaa: string) {
  const user = userEvent.setup()
  await user.clear(campo)
  await user.type(campo, ddmmaaaa)
}

describe('Reservas Index', () => {
  let requisicoes: URL[]

  beforeEach(() => {
    requisicoes = []
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url)
      if (url.pathname === '/reservas') requisicoes.push(url)
    })
  })

  afterEach(() => {
    server.events.removeAllListeners()
    vi.useRealTimers()
  })

  function fixar_data(ano: number, mes_zero: number, dia: number) {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(ano, mes_zero, dia))
  }

  it('exports ReservasPage component correctly', () => {
    expect(ReservasPage).toBeDefined()
  })

  it('shows the orange check-in badge on the row of a reservation in check_in', async () => {
    renderizar(PERIODO_ABERTO)

    const link = await screen.findByRole('link', { name: 'RES-0104' })
    const row = link.closest('tr') as HTMLElement
    const badge = within(row).getByText('Check-in')

    expect(badge).toHaveClass('text-status-checkin-foreground')
  })

  describe('US1 - mês atual por padrão', () => {
    it('mostra o mês atual nos campos, dentro do formulário de busca antes de "Pesquisar", e lista vazia', async () => {
      fixar_data(2026, 10, 23)
      renderizar('/reservas')

      expect(
        await screen.findByText('Nenhuma reserva encontrada.')
      ).toBeVisible()
      expect(campo_de()).toHaveValue('01/11/2026')
      expect(campo_ate()).toHaveValue('30/11/2026')

      const form = campo_de().closest('form') as HTMLFormElement
      const pesquisar = within(form).getByRole('button', { name: /pesquisar/i })
      expect(form).toContainElement(campo_ate())
      expect(
        campo_ate().compareDocumentPosition(pesquisar) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        screen
          .getByPlaceholderText(/buscar por código/i)
          .compareDocumentPosition(campo_de()) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })

    it('envia check_in_de e check_in_ate do mês atual na consulta', async () => {
      fixar_data(2026, 10, 23)
      renderizar('/reservas')

      await screen.findByText('Nenhuma reserva encontrada.')

      const ultima = requisicoes.at(-1) as URL
      expect(ultima.searchParams.get('check_in_de')).toBe('2026-11-01')
      expect(ultima.searchParams.get('check_in_ate')).toBe('2026-11-30')
    })

    it('lista as reservas de dezembro quando hoje é 15/12/2026', async () => {
      fixar_data(2026, 11, 15)
      renderizar('/reservas')

      expect(
        await screen.findByRole('link', { name: 'RES-0001' })
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'RES-0104' })).toBeInTheDocument()
      expect(campo_de()).toHaveValue('01/12/2026')
      expect(campo_ate()).toHaveValue('31/12/2026')
    })
  })

  describe('US2 - escolher outro período', () => {
    it('filtra pelo período digitado e grava os dois parâmetros na URL', async () => {
      fixar_data(2026, 11, 15)
      renderizar('/reservas')
      await screen.findByRole('link', { name: 'RES-0001' })

      await digitar_data(campo_de(), '05122026')
      await digitar_data(campo_ate(), '10122026')

      await waitFor(() => {
        expect(
          screen.queryByRole('link', { name: 'RES-0001' })
        ).not.toBeInTheDocument()
      })
      expect(
        await screen.findByRole('link', { name: 'RES-0104' })
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'RES-0103' })).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'RES-0101' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'RES-0102' })
      ).not.toBeInTheDocument()
      const params = search_atual()
      expect(params.get('check_in_de')).toBe('2026-12-05')
      expect(params.get('check_in_ate')).toBe('2026-12-10')
    })

    it('volta para a página 1 e mantém busca e status ao alterar o período', async () => {
      fixar_data(2026, 11, 15)
      renderizar('/reservas?pagina=3&busca=Maria&status=confirmada')
      await screen.findByText('Gestão de Reservas')

      await digitar_data(campo_de(), '05122026')

      await waitFor(() => {
        expect(search_atual().get('check_in_de')).toBe('2026-12-05')
      })
      const params = search_atual()
      expect(params.get('pagina')).toBe('1')
      expect(params.get('busca')).toBe('Maria')
      expect(params.get('status')).toBe('confirmada')
    })

    it('mantém o período ao pesquisar por texto', async () => {
      const user = userEvent.setup()
      renderizar('/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-31')
      await screen.findByRole('link', { name: 'RES-0001' })

      await user.type(screen.getByPlaceholderText(/buscar por código/i), 'Ana')
      await user.click(screen.getByRole('button', { name: /pesquisar/i }))

      await waitFor(() => {
        expect(search_atual().get('busca')).toBe('Ana')
      })
      expect(search_atual().get('check_in_de')).toBe('2026-12-01')
      expect(search_atual().get('check_in_ate')).toBe('2026-12-31')
      expect(campo_de()).toHaveValue('01/12/2026')
    })

    it('ajusta "Check-in até" para o mesmo dia quando "Check-in de" passa do fim', async () => {
      renderizar('/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-10')
      await screen.findByRole('link', { name: 'RES-0101' })

      await digitar_data(campo_de(), '15122026')

      await waitFor(() => {
        expect(campo_ate()).toHaveValue('15/12/2026')
      })
      expect(campo_de()).toHaveValue('15/12/2026')
      expect(search_atual().get('check_in_ate')).toBe('2026-12-15')
    })

    it('ajusta "Check-in de" para o mesmo dia quando "Check-in até" fica antes do início', async () => {
      renderizar('/reservas?check_in_de=2026-12-15&check_in_ate=2026-12-20')
      await screen.findByRole('link', { name: 'RES-0001' })

      await digitar_data(campo_ate(), '10122026')

      await waitFor(() => {
        expect(campo_de()).toHaveValue('10/12/2026')
      })
      expect(campo_ate()).toHaveValue('10/12/2026')
      expect(search_atual().get('check_in_de')).toBe('2026-12-10')
    })

    it('preenche os campos a partir dos parâmetros da URL', async () => {
      renderizar('/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-31')

      expect(campo_de()).toHaveValue('01/12/2026')
      expect(campo_ate()).toHaveValue('31/12/2026')
      expect(
        await screen.findByRole('link', { name: 'RES-0001' })
      ).toBeInTheDocument()
    })

    it('não aplica data incompleta e mantém o período anterior', async () => {
      const user = userEvent.setup()
      renderizar('/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-31')
      await screen.findByRole('link', { name: 'RES-0001' })
      const antes = requisicoes.length

      await user.type(campo_de(), '{Backspace}{Backspace}{Backspace}')

      expect(search_atual().get('check_in_de')).toBe('2026-12-01')
      expect(requisicoes.length).toBe(antes)
    })

    it('"Limpar filtros" não altera o período nem o contador de "Mais filtros"', async () => {
      const user = userEvent.setup()
      renderizar(
        '/reservas?status=confirmada&check_in_de=2026-12-01&check_in_ate=2026-12-31'
      )
      await screen.findByRole('link', { name: 'RES-0001' })

      const gatilho = screen.getByTestId('more-filters-trigger')
      expect(within(gatilho).getByText('1')).toBeInTheDocument()

      await user.click(gatilho)
      await user.click(await screen.findByTestId('clear-more-filters'))

      await waitFor(() => {
        expect(search_atual().has('status')).toBe(false)
      })
      expect(search_atual().get('check_in_de')).toBe('2026-12-01')
      expect(search_atual().get('check_in_ate')).toBe('2026-12-31')
    })

    it('ignora data inválida na URL e usa o mês atual', async () => {
      fixar_data(2026, 10, 23)
      renderizar('/reservas?check_in_de=2026-13-45')

      expect(
        await screen.findByText('Nenhuma reserva encontrada.')
      ).toBeVisible()
      expect(campo_de()).toHaveValue('01/11/2026')
      expect(campo_ate()).toHaveValue('30/11/2026')
    })
  })

  describe('US3 - remover limites', () => {
    it('apagar "Check-in até" persiste check_in_ate vazio e remove o limite da consulta', async () => {
      fixar_data(2026, 10, 23)
      const user = userEvent.setup()
      renderizar('/reservas')
      await screen.findByText('Nenhuma reserva encontrada.')

      await user.clear(campo_ate())

      expect(
        await screen.findByRole('link', { name: 'RES-0001' })
      ).toBeInTheDocument()
      expect(search_atual().has('check_in_ate')).toBe(true)
      expect(search_atual().get('check_in_ate')).toBe('')
      expect(campo_ate()).toHaveValue('')
      expect(campo_de()).toHaveValue('01/11/2026')
      const ultima = requisicoes.at(-1) as URL
      expect(ultima.searchParams.get('check_in_de')).toBe('2026-11-01')
      expect(ultima.searchParams.has('check_in_ate')).toBe(false)
    })

    it('apagar os dois campos lista as cinco reservas de dezembro', async () => {
      fixar_data(2026, 10, 23)
      const user = userEvent.setup()
      renderizar('/reservas')
      await screen.findByText('Nenhuma reserva encontrada.')

      await user.clear(campo_de())
      await user.clear(campo_ate())

      for (const codigo of [
        'RES-0001',
        'RES-0101',
        'RES-0102',
        'RES-0103',
        'RES-0104',
      ]) {
        expect(
          await screen.findByRole('link', { name: codigo })
        ).toBeInTheDocument()
      }
    })

    it('exibe campos vazios quando a URL tem os dois parâmetros vazios', async () => {
      fixar_data(2026, 10, 23)
      renderizar(PERIODO_ABERTO)

      expect(campo_de()).toHaveValue('')
      expect(campo_ate()).toHaveValue('')
      expect(
        await screen.findByRole('link', { name: 'RES-0001' })
      ).toBeInTheDocument()
    })

    it('exibe o mês atual de novo ao abrir /reservas sem parâmetros', async () => {
      fixar_data(2026, 10, 23)
      renderizar('/reservas')

      expect(campo_de()).toHaveValue('01/11/2026')
      expect(campo_ate()).toHaveValue('30/11/2026')
      expect(
        await screen.findByText('Nenhuma reserva encontrada.')
      ).toBeVisible()
    })
  })
})
