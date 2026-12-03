import type { ReservaHospede } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CEP_FOUND,
  CEP_UNAVAILABLE,
  cep_lookup_requests,
} from '@/mocks/ceps/ceps_handlers'
import { ModalEditarFichaFnrh } from './modal_editar_ficha_fnrh'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const makeHospede = (over: Record<string, unknown> = {}) =>
  ({
    id: 'h-1',
    posicao: 1,
    nome_completo: 'Ana Souza',
    cidade: 'Campinas',
    estado: 'SP',
    logradouro: 'Rua A',
    numero_endereco: '10',
    bairro: 'Centro',
    cep: '13000-000',
    ...over,
  }) as unknown as ReservaHospede

function setup(
  props: {
    hospede?: ReservaHospede | null
    hospedePrincipal?: ReservaHospede | null
    titularContato?: { telefone?: string | null; email?: string | null } | null
    isPending?: boolean
  } = {}
) {
  const onOpenChange = vi.fn()
  const onSubmit = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ModalEditarFichaFnrh
        open
        hospede={props.hospede === undefined ? makeHospede() : props.hospede}
        hospedePrincipal={props.hospedePrincipal}
        {...(props.titularContato !== undefined
          ? { titularContato: props.titularContato }
          : {})}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        isPending={props.isPending ?? false}
      />
    </QueryClientProvider>
  )
  return { onOpenChange, onSubmit }
}

describe('ModalEditarFichaFnrh', () => {
  beforeEach(() => vi.clearAllMocks())

  it('exibe titulo de titular e preenche o formulario com dados existentes', () => {
    setup()

    expect(
      screen.getByRole('dialog', { name: 'Ficha FNRH - Hóspede Titular' })
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Nome Completo *')).toHaveValue('Ana Souza')
    expect(screen.getByLabelText('Cidade *')).toHaveValue('Campinas')
    expect(screen.getByLabelText('Nacionalidade *')).toHaveValue('Brasileira')
    expect(screen.getByLabelText('País *')).toHaveValue('Brasil')
  })

  it('exibe titulo com a posicao para demais hospedes', () => {
    setup({ hospede: makeHospede({ posicao: 3 }) })

    expect(
      screen.getByRole('dialog', { name: 'Ficha FNRH - Hóspede 3' })
    ).toBeInTheDocument()
  })

  it('aplica mascara ao digitar o telefone', async () => {
    const user = userEvent.setup()
    setup()

    await user.type(
      screen.getByLabelText('Celular / WhatsApp *'),
      '11999998888'
    )

    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
      '(11) 99999-8888'
    )
  })

  it('nao oferece salvar rascunho', () => {
    setup()

    expect(screen.queryByRole('button', { name: /rascunho/i })).toBeNull()
  })

  it('salva a ficha com a posicao do hospede sem enviar concluir (Rev. 2, RF28)', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup()

    await user.clear(screen.getByLabelText('Profissão *'))
    await user.type(screen.getByLabelText('Profissão *'), 'Médica')
    await user.click(screen.getByRole('button', { name: 'Salvar Ficha' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const arg = onSubmit.mock.calls[0][0]
    expect(arg.posicao).toBe(1)
    expect(arg.data).toMatchObject({
      nome_completo: 'Ana Souza',
      profissao: 'Médica',
    })
    expect(arg.data).not.toHaveProperty('concluir')
  })

  it('abre e salva a ficha de uma posição vazia (id null) pela posição (Rev. 1, CA24)', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup({
      hospede: makeHospede({
        id: null,
        hospede_id: null,
        posicao: 2,
        nome_completo: null,
        cidade: null,
        estado: null,
        logradouro: null,
        numero_endereco: null,
        bairro: null,
        cep: null,
      }),
    })

    expect(
      screen.getByRole('dialog', { name: 'Ficha FNRH - Hóspede 2' })
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nome Completo *'), 'Beto Lima')
    await user.click(screen.getByRole('button', { name: 'Salvar Ficha' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0].posicao).toBe(2)
    expect(onSubmit.mock.calls[0][0].data).toMatchObject({
      nome_completo: 'Beto Lima',
    })
    expect(onSubmit.mock.calls[0][0].data).not.toHaveProperty('concluir')
  })

  it('desabilita o botao e mostra Salvando enquanto pendente', () => {
    setup({ isPending: true })

    expect(screen.getByRole('button', { name: 'Salvando...' })).toBeDisabled()
  })

  it('nao submete quando nao ha hospede selecionado', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup({ hospede: null })

    await user.click(screen.getByRole('button', { name: 'Salvar Ficha' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('nao oferece copiar endereco para o titular', () => {
    setup()

    expect(
      screen.queryByRole('button', { name: /copiar do hóspede principal/i })
    ).not.toBeInTheDocument()
  })

  it('copia o endereco do hospede principal e mostra toast de sucesso', async () => {
    const user = userEvent.setup()
    const { onSubmit } = setup({
      hospede: makeHospede({
        id: 'h-2',
        posicao: 2,
        cidade: '',
        estado: '',
        logradouro: '',
        numero_endereco: '',
        bairro: '',
        cep: '',
      }),
      hospedePrincipal: makeHospede({ complemento: 'Apto 5' }),
    })

    await user.click(
      screen.getByRole('button', { name: /copiar do hóspede principal/i })
    )

    expect(screen.getByLabelText('Logradouro / Rua *')).toHaveValue('Rua A')
    expect(screen.getByLabelText('Cidade *')).toHaveValue('Campinas')
    expect(screen.getByLabelText('Estado / UF *')).toHaveValue('SP')
    expect(screen.getByLabelText('CEP')).toHaveValue('13000-000')
    expect(screen.getByLabelText('Complemento')).toHaveValue('Apto 5')
    expect(toast.success).toHaveBeenCalledWith(
      'Endereço do hóspede principal copiado com sucesso!'
    )

    await user.click(screen.getByRole('button', { name: 'Salvar Ficha' }))
    expect(onSubmit.mock.calls[0][0].data).toMatchObject({ bairro: 'Centro' })
  })

  it('exibe toast de erro ao copiar sem hospede principal', async () => {
    const user = userEvent.setup()
    setup({ hospede: makeHospede({ posicao: 2 }), hospedePrincipal: null })

    await user.click(
      screen.getByRole('button', { name: /copiar do hóspede principal/i })
    )

    expect(toast.error).toHaveBeenCalledWith(
      'Dados do hóspede principal não disponíveis.'
    )
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('mantem telefone e e-mail proprios do hospede quando preenchidos (sem contato do titular)', () => {
    setup({
      hospede: makeHospede({ telefone: '(11) 98888-7777', email: 'ana@x.com' }),
    })

    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
      '(11) 98888-7777'
    )
    expect(screen.getByLabelText('E-mail *')).toHaveValue('ana@x.com')
  })

  describe('contato da reserva como fallback da ficha do titular', () => {
    const titularContato = {
      telefone: '21999990000',
      email: 'fernanda@globo.com',
    }

    it('preenche celular e e-mail da ficha do titular com os da reserva quando vazios', () => {
      setup({
        hospede: makeHospede({ posicao: 1, telefone: null, email: null }),
        titularContato,
      })

      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
        '(21) 99999-0000'
      )
      expect(screen.getByLabelText('E-mail *')).toHaveValue(
        'fernanda@globo.com'
      )
    })

    it('envia o contato da reserva no payload ao salvar a ficha do titular', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup({
        hospede: makeHospede({ posicao: 1, telefone: '', email: '' }),
        titularContato,
      })

      await user.click(screen.getByRole('button', { name: 'Salvar Ficha' }))

      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        telefone: '(21) 99999-0000',
        email: 'fernanda@globo.com',
      })
    })

    it('prioriza telefone e e-mail ja gravados no hospede sobre o fallback', () => {
      setup({
        hospede: makeHospede({
          posicao: 1,
          telefone: '(11) 98888-7777',
          email: 'ana@x.com',
        }),
        titularContato,
      })

      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
        '(11) 98888-7777'
      )
      expect(screen.getByLabelText('E-mail *')).toHaveValue('ana@x.com')
    })

    it('aplica o fallback por campo: telefone proprio e e-mail da reserva', () => {
      setup({
        hospede: makeHospede({
          posicao: 1,
          telefone: '(11) 98888-7777',
          email: null,
        }),
        titularContato,
      })

      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
        '(11) 98888-7777'
      )
      expect(screen.getByLabelText('E-mail *')).toHaveValue(
        'fernanda@globo.com'
      )
    })

    it('nao usa o fallback em fichas de hospedes que nao sao o titular', () => {
      setup({
        hospede: makeHospede({ posicao: 2, telefone: null, email: null }),
        titularContato,
      })

      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue('')
      expect(screen.getByLabelText('E-mail *')).toHaveValue('')
    })

    it('deixa os campos vazios quando a reserva nao tem contato', () => {
      setup({
        hospede: makeHospede({ posicao: 1, telefone: null, email: null }),
        titularContato: { telefone: null, email: null },
      })

      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue('')
      expect(screen.getByLabelText('E-mail *')).toHaveValue('')
    })
  })

  describe('endereço: CEP, "Estrangeiro" e consulta', () => {
    const cep_input = () => screen.getByRole('textbox', { name: /^CEP/ })
    const estrangeiro = () =>
      screen.getByRole('checkbox', { name: 'Estrangeiro' })
    const salvar = () => screen.getByRole('button', { name: 'Salvar Ficha' })

    async function consultar(user: ReturnType<typeof userEvent.setup>) {
      await user.clear(cep_input())
      await user.type(cep_input(), CEP_FOUND)
      await waitFor(() =>
        expect(screen.getByLabelText('Logradouro / Rua *')).toHaveValue(
          'Avenida Paulista'
        )
      )
    }

    it('começa a seção de endereço com CEP e "Estrangeiro" (CA02)', () => {
      setup()

      const titulo = screen.getByRole('heading', {
        name: /endereço residencial/i,
      })
      const segue = (a: Node, b: Node) =>
        Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

      expect(segue(titulo, cep_input())).toBe(true)
      expect(segue(cep_input(), estrangeiro())).toBe(true)
      for (const rotulo of [
        'Logradouro / Rua *',
        'Número *',
        'Complemento',
        'Bairro *',
        'Cidade *',
        'Estado / UF *',
        'País *',
      ]) {
        expect(segue(estrangeiro(), screen.getByLabelText(rotulo))).toBe(true)
      }
    })

    it('preenche o endereço pelo CEP e envia endereco_estrangeiro e cmun, mantendo o número (CA01)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup()

      await consultar(user)

      expect(screen.getByLabelText('Bairro *')).toHaveValue('Bela Vista')
      expect(screen.getByLabelText('Cidade *')).toHaveValue('São Paulo')
      expect(screen.getByLabelText('Estado / UF *')).toHaveValue('SP')
      expect(screen.getByLabelText('País *')).toHaveValue('Brasil')
      expect(screen.getByLabelText('Número *')).toHaveValue('10')
      await user.click(salvar())

      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: '01310930',
        logradouro: 'Avenida Paulista',
        numero_endereco: '10',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('mantém o código postal estrangeiro sem consulta e envia cmun null (CA03)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup()

      await user.click(estrangeiro())
      await user.clear(cep_input())
      await user.type(cep_input(), 'SW1A 1AA')
      await user.click(salvar())

      expect(cep_input()).toHaveValue('SW1A 1AA')
      expect(cep_lookup_requests).toHaveLength(0)
      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: 'SW1A 1AA',
        endereco_estrangeiro: true,
        cmun: null,
      })
    })

    it('envia cmun null quando a cidade muda depois da consulta (CA14)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup()

      await consultar(user)
      await user.clear(screen.getByLabelText('Cidade *'))
      await user.type(screen.getByLabelText('Cidade *'), 'Osasco')
      await user.click(salvar())

      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cidade: 'Osasco',
        cmun: null,
      })
    })

    it('mostra o toast de indisponível e ainda salva a ficha (CA08)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup()

      await user.clear(cep_input())
      await user.type(cep_input(), CEP_UNAVAILABLE)
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          'Serviço de consulta de endereços indisponível no momento'
        )
      )
      await user.click(salvar())

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: CEP_UNAVAILABLE,
        logradouro: 'Rua A',
        cmun: null,
      })
    })

    it('abre a ficha salva sem consultar e devolve as flags (CA12)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup({
        hospede: makeHospede({
          cep: '01310930',
          endereco_estrangeiro: false,
          cmun: '3550308',
        }),
      })

      expect(cep_input()).toHaveValue('01310-930')
      expect(estrangeiro()).not.toBeChecked()
      await user.click(salvar())

      expect(cep_lookup_requests).toHaveLength(0)
      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: '01310930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('a cópia do hóspede principal inclui endereco_estrangeiro e o código postal (RF13)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup({
        hospede: makeHospede({
          id: 'h-2',
          posicao: 2,
          cep: '',
          logradouro: '',
          cidade: '',
          estado: '',
          bairro: '',
        }),
        hospedePrincipal: makeHospede({
          cep: 'SW1A 1AA',
          logradouro: 'Downing Street',
          cidade: 'London',
          estado: '',
          pais_residencia: 'Reino Unido',
          endereco_estrangeiro: true,
          cmun: null,
        }),
      })

      await user.click(
        screen.getByRole('button', { name: /copiar do hóspede principal/i })
      )

      expect(estrangeiro()).toBeChecked()
      expect(cep_input()).toHaveValue('SW1A 1AA')
      await user.click(salvar())
      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: 'SW1A 1AA',
        endereco_estrangeiro: true,
        cmun: null,
      })
      expect(cep_lookup_requests).toHaveLength(0)
    })

    it('a cópia do hóspede principal inclui o cmun brasileiro (RF13)', async () => {
      const user = userEvent.setup()
      const { onSubmit } = setup({
        hospede: makeHospede({ id: 'h-2', posicao: 2, cep: '' }),
        hospedePrincipal: makeHospede({
          cep: '13000000',
          endereco_estrangeiro: false,
          cmun: '3509502',
        }),
      })

      await user.click(
        screen.getByRole('button', { name: /copiar do hóspede principal/i })
      )
      await user.click(salvar())

      expect(onSubmit.mock.calls[0][0].data).toMatchObject({
        cep: '13000000',
        endereco_estrangeiro: false,
        cmun: '3509502',
      })
      expect(cep_lookup_requests).toHaveLength(0)
    })
  })
})
