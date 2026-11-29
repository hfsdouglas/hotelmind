import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CEP_FOUND, cep_lookup_requests } from '@/mocks/ceps/ceps_handlers'
import {
  CNPJ_FOUND,
  CNPJ_NOT_FOUND,
  CNPJ_PARTIAL,
  cnpj_found_fixture,
  cnpj_lookup_requests,
  cnpj_partial_fixture,
  reset_cnpj_lookup_requests,
} from '@/mocks/cnpjs/cnpjs_handlers'
import { ParceiroForm, type ParceiroFormState } from './parceiro_form'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

function setup(props: Partial<React.ComponentProps<typeof ParceiroForm>> = {}) {
  const onSubmit = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ParceiroForm
          title="Novo Parceiro"
          backTo="/parceiros"
          onSubmit={onSubmit}
          {...props}
        />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { onSubmit }
}

const salvar = () => screen.getByRole('button', { name: /salvar parceiro/i })

async function escolher(indice: number, opcao: RegExp) {
  await userEvent.click(screen.getAllByRole('combobox')[indice])
  await userEvent.click(await screen.findByRole('option', { name: opcao }))
}

describe('ParceiroForm', () => {
  it('renderiza título, link de voltar e botão de salvar', () => {
    setup()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Novo Parceiro' })
    ).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/parceiros')
    expect(salvar()).toBeInTheDocument()
  })

  it('usa o rótulo de envio customizado', () => {
    setup({ submitLabel: 'Criar' })
    expect(screen.getByRole('button', { name: 'Criar' })).toBeInTheDocument()
  })

  it('mostra campos de PJ por padrão', () => {
    setup()

    expect(screen.getByLabelText(/razão social/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nome fantasia/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^cnpj/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/inscrição estadual/i)).toBeInTheDocument()
  })

  it('exige razão social antes de enviar', async () => {
    const { onSubmit } = setup()

    await userEvent.click(salvar())

    expect(screen.getByText('Razão social é obrigatória.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('exige CNPJ para parceiro nacional PJ', async () => {
    const { onSubmit } = setup()

    await userEvent.type(screen.getByLabelText(/razão social/i), 'Agência Sol')
    await userEvent.click(salvar())

    expect(screen.getByText('Informe um CNPJ válido.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('troca para PF ao selecionar agente autônomo e exige nome completo e CPF', async () => {
    const { onSubmit } = setup()

    await escolher(0, /agente autônomo/i)

    expect(screen.getByLabelText(/nome completo/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^cpf/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/nome fantasia/i)).not.toBeInTheDocument()

    await userEvent.type(screen.getByLabelText(/nome completo/i), 'João')
    await userEvent.click(salvar())

    expect(screen.getByText('Informe um CPF válido.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('exige nome completo para PF sem nome', async () => {
    setup({
      initialData: { tipo_parceiro: 'agente_autonomo', tipo_pessoa: 'PF' },
    })

    await userEvent.click(salvar())

    expect(screen.getByText('Nome completo é obrigatório.')).toBeInTheDocument()
  })

  it('dispensa documento e oculta inscrição estadual para parceiro estrangeiro', async () => {
    const { onSubmit } = setup()

    await userEvent.type(screen.getByLabelText(/razão social/i), 'Foreign Ltd')
    await userEvent.click(
      screen.getByRole('checkbox', { name: /parceiro estrangeiro/i })
    )

    expect(screen.getByLabelText(/tax id/i)).toBeInTheDocument()
    expect(
      screen.queryByLabelText(/inscrição estadual/i)
    ).not.toBeInTheDocument()

    await userEvent.click(salvar())

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        razao_social: 'Foreign Ltd',
        estrangeiro: true,
        documento: null,
      })
    )
  })

  it('envia o payload normalizado (trim, nulos, UF maiúscula, país padrão)', async () => {
    const { onSubmit } = setup()

    await userEvent.type(
      screen.getByLabelText(/razão social/i),
      '  Agência Sol  '
    )
    await userEvent.type(screen.getByLabelText(/^cnpj/i), '12.345.678/0001-90')
    await userEvent.type(screen.getByLabelText(/^estado/i), 'sp')
    await userEvent.type(screen.getByLabelText(/cidade/i), ' Santos ')
    await userEvent.type(
      screen.getByPlaceholderText(/anotações internas/i),
      '  nota  '
    )
    await userEvent.click(salvar())

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const payload: ParceiroFormState = onSubmit.mock.calls[0][0]
    expect(payload).toMatchObject({
      tipo_parceiro: 'agencia_viagens',
      tipo_pessoa: 'PJ',
      razao_social: 'Agência Sol',
      nome_fantasia: null,
      documento: '12345678000190',
      estado: 'SP',
      cidade: 'Santos',
      pais: 'Brasil',
      observacoes: 'nota',
      modelo_tarifario: 'comissionada',
      politica_faturamento: 'prepago',
      comissao_padrao: 0,
      contatos: [],
    })
  })

  it('inclui regras comerciais e contatos editados no payload', async () => {
    const { onSubmit } = setup()

    await userEvent.type(screen.getByLabelText(/razão social/i), 'Agência Sol')
    await userEvent.type(screen.getByLabelText(/^cnpj/i), '123')
    await userEvent.type(screen.getByLabelText(/comissão padrão/i), '12')
    await userEvent.type(screen.getByLabelText(/^nome \*/i), 'Carlos')
    await userEvent.type(screen.getByLabelText(/e-mail/i), 'c@x.com')
    await userEvent.type(screen.getByLabelText(/telefone/i), '1199')
    await userEvent.click(screen.getByRole('button', { name: /adicionar/i }))
    await userEvent.click(salvar())

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        comissao_padrao: 12,
        contatos: [
          expect.objectContaining({ nome: 'Carlos', email: 'c@x.com' }),
        ],
      })
    )
  })

  it('preenche os campos a partir de initialData (edição)', () => {
    setup({
      initialData: {
        tipo_parceiro: 'operadora_turismo',
        razao_social: 'Operadora Mar',
        documento: '99.999.999/0001-99',
        cidade: 'Recife',
        comissao_padrao: 8,
        contatos: [
          {
            tipo_contato: 'financeiro',
            nome: 'Ana',
            email: 'ana@x.com',
            telefone: '11',
            cargo: null,
          },
        ],
      },
    })

    expect(screen.getByLabelText(/razão social/i)).toHaveValue('Operadora Mar')
    expect(screen.getByLabelText(/^cnpj/i)).toHaveValue('99.999.999/0001-99')
    expect(screen.getByLabelText(/cidade/i)).toHaveValue('Recife')
    expect(screen.getByLabelText(/comissão padrão/i)).toHaveValue(8)
    expect(screen.getByText('Ana')).toBeInTheDocument()
  })

  it('desabilita o botão de salvar enquanto envia', () => {
    setup({ isSubmitting: true })

    expect(screen.getByRole('button', { name: /salv/i })).toBeDisabled()
  })

  it('renderiza o botão de envio customizado quando fornecido', () => {
    setup({ submitButtonNode: <button type="submit">Gravar tudo</button> })

    expect(
      screen.getByRole('button', { name: 'Gravar tudo' })
    ).toBeInTheDocument()
  })

  describe('endereço: CEP, "Estrangeiro" e consulta', () => {
    beforeEach(() => vi.clearAllMocks())

    const parceiro_checkbox = () =>
      screen.getByRole('checkbox', { name: /parceiro estrangeiro/i })
    const endereco_checkbox = () =>
      screen.getByRole('checkbox', { name: 'Estrangeiro' })
    const cep_input = () => screen.getByLabelText(/^cep/i)

    async function preencher_identificacao() {
      await userEvent.type(
        screen.getByLabelText(/razão social/i),
        'Agência Sol'
      )
      await userEvent.type(screen.getByLabelText(/^cnpj/i), '11222333000181')
    }

    async function consultar_cep() {
      await userEvent.type(cep_input(), CEP_FOUND)
      await waitFor(() =>
        expect(screen.getByLabelText(/^logradouro/i)).toHaveValue(
          'Avenida Paulista'
        )
      )
    }

    it('começa a seção de endereço com CEP e "Estrangeiro" (CA02)', () => {
      setup()

      const titulo = screen.getByRole('heading', { name: /endereço postal/i })
      const segue = (a: Node, b: Node) =>
        Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

      expect(segue(titulo, cep_input())).toBe(true)
      expect(segue(cep_input(), endereco_checkbox())).toBe(true)
      for (const rotulo of [
        /^logradouro/i,
        /^número$/i,
        /^complemento/i,
        /^bairro/i,
        /^cidade/i,
        /^estado/i,
        /^país/i,
      ]) {
        expect(segue(endereco_checkbox(), screen.getByLabelText(rotulo))).toBe(
          true
        )
      }
    })

    it('preenche o endereço pelo CEP e envia endereco_estrangeiro e cmun (CA01)', async () => {
      const { onSubmit } = setup()

      await preencher_identificacao()
      await consultar_cep()

      expect(screen.getByLabelText(/^bairro/i)).toHaveValue('Bela Vista')
      expect(screen.getByLabelText(/^cidade/i)).toHaveValue('São Paulo')
      expect(screen.getByLabelText(/^estado/i)).toHaveValue('SP')
      expect(screen.getByLabelText(/^país/i)).toHaveValue('Brasil')
      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cep: '01310930',
          endereco_estrangeiro: false,
          cmun: '3550308',
          logradouro: 'Avenida Paulista',
        })
      )
    })

    it('copia o "Estrangeiro" do parceiro para o do endereço (RF14)', async () => {
      setup()

      await userEvent.click(parceiro_checkbox())
      expect(endereco_checkbox()).toBeChecked()

      await userEvent.click(parceiro_checkbox())
      expect(endereco_checkbox()).not.toBeChecked()
    })

    it('permite mudar o "Estrangeiro" do endereço depois da cópia (RF14)', async () => {
      const { onSubmit } = setup()

      await userEvent.type(
        screen.getByLabelText(/razão social/i),
        'Foreign Ltd'
      )
      await userEvent.click(parceiro_checkbox())
      await userEvent.click(endereco_checkbox())
      await userEvent.type(cep_input(), '01310930')
      await waitFor(() =>
        expect(screen.getByLabelText(/^logradouro/i)).toHaveValue(
          'Avenida Paulista'
        )
      )
      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          estrangeiro: true,
          endereco_estrangeiro: false,
          cep: '01310930',
        })
      )
    })

    it('mantém o código postal estrangeiro sem máscara e sem consulta (CA03)', async () => {
      const { onSubmit } = setup()

      await preencher_identificacao()
      await userEvent.click(endereco_checkbox())
      await userEvent.type(cep_input(), 'SW1A 1AA')
      await userEvent.click(salvar())

      expect(cep_input()).toHaveValue('SW1A 1AA')
      expect(cep_lookup_requests).toHaveLength(0)
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cep: 'SW1A 1AA',
          endereco_estrangeiro: true,
          cmun: null,
        })
      )
    })

    it('exige 8 dígitos no CEP brasileiro e não envia (CA11)', async () => {
      const { onSubmit } = setup()

      await preencher_identificacao()
      await userEvent.type(cep_input(), '0131093')
      await userEvent.click(salvar())

      expect(
        await screen.findByText('CEP deve ter 8 dígitos.')
      ).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('envia cmun null quando a cidade muda depois da consulta (CA14)', async () => {
      const { onSubmit } = setup()

      await preencher_identificacao()
      await consultar_cep()
      await userEvent.clear(screen.getByLabelText(/^cidade/i))
      await userEvent.type(screen.getByLabelText(/^cidade/i), 'Osasco')
      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ cidade: 'Osasco', cmun: null })
      )
    })

    it('abre a edição com as flags salvas e sem consultar (CA12)', async () => {
      const { onSubmit } = setup({
        initialData: {
          tipo_parceiro: 'operadora_turismo',
          razao_social: 'Operadora Mar',
          documento: '11222333000181',
          cep: '01310930',
          cidade: 'São Paulo',
          estado: 'SP',
          endereco_estrangeiro: false,
          cmun: '3550308',
        },
      })

      expect(cep_input()).toHaveValue('01310-930')
      expect(endereco_checkbox()).not.toBeChecked()
      await userEvent.click(salvar())

      expect(cep_lookup_requests).toHaveLength(0)
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cep: '01310930',
          endereco_estrangeiro: false,
          cmun: '3550308',
        })
      )
    })

    it('abre um endereço estrangeiro salvo com "Estrangeiro" marcado (CA12)', () => {
      setup({
        initialData: {
          tipo_parceiro: 'operadora_turismo',
          razao_social: 'Foreign Ltd',
          estrangeiro: true,
          cep: 'SW1A 1AA',
          endereco_estrangeiro: true,
          cmun: null,
        },
      })

      expect(endereco_checkbox()).toBeChecked()
      expect(cep_input()).toHaveValue('SW1A 1AA')
      expect(cep_lookup_requests).toHaveLength(0)
    })
  })

  describe('consulta de CNPJ', () => {
    beforeEach(() => {
      vi.clearAllMocks()
      reset_cnpj_lookup_requests()
    })

    const cnpj_input = () => screen.getByLabelText(/^cnpj/i)

    async function consultar_cnpj(cnpj: string) {
      await userEvent.type(cnpj_input(), cnpj)
      await waitFor(() => expect(cnpj_lookup_requests).toContain(cnpj))
    }

    it('mostra o CNPJ com máscara e envia apenas os dígitos (RF06)', async () => {
      const { onSubmit } = setup()

      await userEvent.type(
        screen.getByLabelText(/razão social/i),
        'Agência Sol'
      )
      await userEvent.type(cnpj_input(), '11222333')

      expect(cnpj_input()).toHaveValue('11.222.333')
      await userEvent.type(cnpj_input(), '000181')
      expect(cnpj_input()).toHaveValue('11.222.333/0001-81')
      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ documento: CNPJ_NOT_FOUND })
      )
    })

    it('preenche dados cadastrais e endereço pelo CNPJ sem consultar o CEP (CA10)', async () => {
      const { onSubmit } = setup()

      await consultar_cnpj(CNPJ_FOUND)

      await waitFor(() =>
        expect(screen.getByLabelText(/razão social/i)).toHaveValue(
          cnpj_found_fixture.razao_social
        )
      )
      expect(screen.getByLabelText(/nome fantasia/i)).toHaveValue(
        cnpj_found_fixture.nome_fantasia
      )
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('01310-930')
      expect(screen.getByLabelText(/^logradouro/i)).toHaveValue(
        cnpj_found_fixture.logradouro
      )
      expect(screen.getByLabelText(/^número$/i)).toHaveValue(
        cnpj_found_fixture.numero
      )
      expect(screen.getByLabelText(/^complemento/i)).toHaveValue(
        cnpj_found_fixture.complemento
      )
      expect(screen.getByLabelText(/^bairro/i)).toHaveValue(
        cnpj_found_fixture.bairro
      )
      expect(screen.getByLabelText(/^cidade/i)).toHaveValue(
        cnpj_found_fixture.cidade
      )
      expect(screen.getByLabelText(/^estado/i)).toHaveValue(
        cnpj_found_fixture.estado
      )
      expect(screen.getByLabelText(/^país/i)).toHaveValue('Brasil')
      expect(cep_lookup_requests).toHaveLength(0)

      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          documento: CNPJ_FOUND,
          razao_social: cnpj_found_fixture.razao_social,
          cep: '01310930',
          cmun: '3550308',
          endereco_estrangeiro: false,
          numero: cnpj_found_fixture.numero,
        })
      )
      expect(cep_lookup_requests).toHaveLength(0)
    })

    it('sobrescreve só com valores não nulos e não troca o país sem endereço (RF07)', async () => {
      setup()

      await userEvent.type(screen.getByLabelText(/razão social/i), 'Antiga')
      await userEvent.type(screen.getByLabelText(/nome fantasia/i), 'Fantasia')
      await userEvent.type(screen.getByLabelText(/^logradouro/i), 'Rua Velha')
      await userEvent.clear(screen.getByLabelText(/^país/i))
      await userEvent.type(screen.getByLabelText(/^país/i), 'Portugal')
      await consultar_cnpj(CNPJ_PARTIAL)

      await waitFor(() =>
        expect(screen.getByLabelText(/razão social/i)).toHaveValue(
          cnpj_partial_fixture.razao_social
        )
      )
      expect(screen.getByLabelText(/nome fantasia/i)).toHaveValue('Fantasia')
      expect(screen.getByLabelText(/^logradouro/i)).toHaveValue('Rua Velha')
      expect(screen.getByLabelText(/^país/i)).toHaveValue('Portugal')
    })

    it('mostra o aviso em 404, mantém os campos e continua salvável (CA12)', async () => {
      const { onSubmit } = setup()

      await userEvent.type(
        screen.getByLabelText(/razão social/i),
        'Agência Sol'
      )
      await consultar_cnpj(CNPJ_NOT_FOUND)

      await waitFor(() =>
        expect(toast.warning).toHaveBeenCalledWith(
          'CNPJ não encontrado. Preencha os dados manualmente.'
        )
      )
      expect(screen.getByLabelText(/razão social/i)).toHaveValue('Agência Sol')
      await userEvent.click(salvar())

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          razao_social: 'Agência Sol',
          documento: CNPJ_NOT_FOUND,
        })
      )
    })

    it('não consulta CNPJ para pessoa física (CA10)', async () => {
      setup({
        initialData: { tipo_parceiro: 'agente_autonomo', tipo_pessoa: 'PF' },
      })

      await userEvent.type(screen.getByLabelText(/^cpf/i), CNPJ_FOUND)
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50))
      })

      expect(cnpj_lookup_requests).toHaveLength(0)
      expect(screen.getByLabelText(/^cpf/i)).not.toHaveValue(
        '19.131.243/0001-97'
      )
    })

    it('não consulta nem mascara o identificador de parceiro estrangeiro (CA10)', async () => {
      setup()

      await userEvent.click(
        screen.getByRole('checkbox', { name: /parceiro estrangeiro/i })
      )
      await userEvent.type(screen.getByLabelText(/tax id/i), CNPJ_FOUND)
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50))
      })

      expect(cnpj_lookup_requests).toHaveLength(0)
      expect(screen.getByLabelText(/tax id/i)).toHaveValue(CNPJ_FOUND)
    })

    it('abre a edição com o CNPJ salvo mascarado e sem consultar (RF06)', () => {
      setup({
        initialData: {
          tipo_parceiro: 'operadora_turismo',
          razao_social: 'Operadora Mar',
          documento: CNPJ_FOUND,
        },
      })

      expect(cnpj_input()).toHaveValue('19.131.243/0001-97')
      expect(cnpj_lookup_requests).toHaveLength(0)
    })
  })
})
