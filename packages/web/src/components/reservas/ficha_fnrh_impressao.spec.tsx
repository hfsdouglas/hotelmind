import type { Hospede, Reserva } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { montar_fichas_impressao } from '@/lib/fnrh_impressao'
import type { MarcaHotel } from '@/types/fnrh_impressao'
import { FichaFnrhImpressao } from './ficha_fnrh_impressao'

function make_hospede(
  posicao: number,
  overrides: Partial<Hospede> = {}
): Hospede {
  return {
    id: `hospede-${posicao}`,
    hospede_id: null,
    posicao,
    ficha_status: 'pendente',
    preenchido_por: null,
    preenchido_em: null,
    nome_completo: null,
    nacionalidade: null,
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
    endereco_estrangeiro: false,
    cmun: null,
    telefone: null,
    email: null,
    motivo_viagem: null,
    meio_transporte: null,
    responsavel_posicao: null,
    ...overrides,
  }
}

function render_ficha(
  hospede: Partial<Hospede> = {},
  {
    marca = null,
    reserva = {},
    indice = 0,
    extras = [],
  }: {
    marca?: MarcaHotel | null
    reserva?: Partial<Reserva>
    indice?: number
    extras?: Hospede[]
  } = {}
) {
  const completa = {
    id: 'reserva-102',
    codigo: 'RES-0102',
    check_in: '2026-12-01',
    check_out: '2026-12-03',
    quantidade_adultos: 2,
    quantidade_criancas: 1,
    quarto: { id: 'q-102', identificacao: '102', categoria_nome: 'Suíte Luxo' },
    hospedes: [make_hospede(1, hospede), ...extras],
    ...reserva,
  } as Reserva
  const ficha = montar_fichas_impressao(completa)[indice]
  return render(<FichaFnrhImpressao ficha={ficha} marca={marca} />)
}

function campo(nome: string) {
  return screen.getByRole('group', { name: nome })
}

const ROTULOS_BILINGUES = [
  'Nome completo - Full name',
  'Telefone - Phone',
  'Celular - Cell Phone',
  'Profissão - Occupation',
  'Nacionalidade - Citizenship',
  'Nasc - Birth date',
  'Nº do documento - Document number',
  'Órgão emissor - Issuing country',
  'Residência permanente - Permanent Address',
  'Número - Number',
  'Cidade - City',
  'Estado - State',
  'CEP - ZIP Code',
  'País - Country',
  'Última procedência - Arriving from',
  'Próximo destino - Next destination',
]

const ROTULOS_VAZIOS = [
  'CPF',
  'Órgão emissor - Issuing country',
  'Celular - Cell Phone',
  'Última procedência - Arriving from',
  'Próximo destino - Next destination',
  'Facebook (opcional)',
  'Instagram (opcional)',
  'Modelo - Model',
  'Placa - Plate',
]

describe('FichaFnrhImpressao', () => {
  describe('conteudo preservado', () => {
    it('renders an article named after the guest order', () => {
      render_ficha({}, { extras: [make_hospede(2)] })

      expect(
        screen.getByRole('article', { name: 'Ficha FNRH - Hóspede 1 de 2' })
      ).toBeInTheDocument()
    })

    it('renders the logo image when the brand is a logo', () => {
      render_ficha(
        {},
        {
          marca: {
            tipo: 'logo',
            src: 'data:image/png;base64,AAAA',
            alt: 'Pousada Mar Azul',
          },
        }
      )

      expect(
        screen.getByRole('img', { name: 'Pousada Mar Azul' })
      ).toHaveAttribute('src', 'data:image/png;base64,AAAA')
    })

    it('renders the hotel name as text when the brand is a name', () => {
      render_ficha({}, { marca: { tipo: 'nome', texto: 'Pousada Mar Azul' } })

      expect(screen.getByText('Pousada Mar Azul')).toBeInTheDocument()
      expect(screen.queryByRole('img')).toBeNull()
    })

    it('renders neither image nor name without a brand', () => {
      render_ficha()

      expect(screen.queryByRole('img')).toBeNull()
    })

    it('renders values as literal text (no HTML injection)', () => {
      render_ficha({ nome_completo: '<script>alert(1)</script>' })

      expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument()
    })

    it('trims string values', () => {
      render_ficha({ nome_completo: '  Ana Souza  ' })

      expect(
        within(campo('Nome completo - Full name')).getByText('Ana Souza')
      ).toBeInTheDocument()
    })

    it('formats the birth date from the YYYY-MM-DD string', () => {
      render_ficha({ data_nascimento: '1990-05-07' })

      expect(campo('Nasc - Birth date')).toHaveTextContent('07/05/1990')
    })

    it('formats ISO timestamps for check-in/out without timezone shift', () => {
      render_ficha(
        {},
        {
          reserva: {
            check_in: '2026-12-01T00:00:00.000Z',
            check_out: '2026-12-03T00:00:00.000Z',
          },
        }
      )

      expect(campo('Check-in')).toHaveTextContent('01/12/2026')
      expect(campo('Check-out')).toHaveTextContent('03/12/2026')
    })

    it('leaves the birth date empty when invalid', () => {
      render_ficha({ data_nascimento: 'não-é-data' })

      expect(campo('Nasc - Birth date')).toHaveTextContent(
        /^Nasc - Birth date$/
      )
    })
  })

  describe('modelo oficial: titulo e rotulos bilingues', () => {
    it('renders the official FNRH title', () => {
      render_ficha()

      expect(
        screen.getByRole('heading', {
          name: 'FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES',
        })
      ).toBeInTheDocument()
    })

    it.each(ROTULOS_BILINGUES)('labels the field "%s" in PT - EN', rotulo => {
      render_ficha()

      expect(campo(rotulo)).toBeInTheDocument()
    })

    it('renders the Email label and the optional social fields', () => {
      render_ficha()

      for (const nome of [
        'Email',
        'Facebook (opcional)',
        'Instagram (opcional)',
      ]) {
        expect(campo(nome)).toBeInTheDocument()
      }
    })

    it('no longer renders the old section tables, headings or labels', () => {
      render_ficha()

      expect(screen.queryByRole('table')).toBeNull()
      expect(screen.queryByRole('rowheader')).toBeNull()
      for (const antigo of [
        'Ficha Nacional de Registro de Hóspedes (FNRH)',
        'Identificação',
        'Contato',
        'Endereço',
        'Viagem',
        'Responsável',
        'Data de nascimento',
      ]) {
        expect(screen.queryByText(antigo)).toBeNull()
      }
      expect(screen.queryByText(/^Reserva RES-/)).toBeNull()
    })

    it('renders the guest signature line', () => {
      render_ficha()

      expect(
        screen.getByText('Assinatura do Hóspede - Guest signature')
      ).toBeInTheDocument()
    })
  })

  describe('campos preenchidos com dados do hospede', () => {
    it('fills identification, contact and address fields', () => {
      render_ficha({
        nome_completo: 'Ana Souza',
        nacionalidade: 'Brasileira',
        profissao: 'Médica',
        numero_documento: '123.456.789-09',
        telefone: '11999998888',
        email: 'ana@example.com',
        cep: '01001-000',
        logradouro: 'Praça da Sé',
        numero_endereco: '10',
        complemento: 'Apto 2',
        bairro: 'Centro',
        cidade: 'São Paulo',
        estado: 'SP',
        pais_residencia: 'Brasil',
      })

      const esperado: Record<string, string> = {
        'Nome completo - Full name': 'Ana Souza',
        'Nacionalidade - Citizenship': 'Brasileira',
        'Profissão - Occupation': 'Médica',
        'Nº do documento - Document number': '123.456.789-09',
        'Telefone - Phone': '11999998888',
        'Número - Number': '10',
        Email: 'ana@example.com',
        'CEP - ZIP Code': '01001-000',
        'Cidade - City': 'São Paulo',
        'Estado - State': 'SP',
        'País - Country': 'Brasil',
      }
      for (const [nome, valor] of Object.entries(esperado)) {
        expect(campo(nome)).toHaveTextContent(valor)
      }
      for (const parte of ['Praça da Sé', 'Apto 2', 'Centro']) {
        expect(
          campo('Residência permanente - Permanent Address')
        ).toHaveTextContent(parte)
      }
    })

    it('keeps the street number out of the address box', () => {
      render_ficha({
        logradouro: 'Praça da Sé',
        numero_endereco: '10',
        bairro: 'Centro',
      })

      expect(
        campo('Residência permanente - Permanent Address')
      ).not.toHaveTextContent(/\b10\b/)
      expect(campo('Número - Number')).toHaveTextContent('10')
    })

    it.each(
      ROTULOS_VAZIOS
    )('prints "%s" as an empty box for handwriting', rotulo => {
      render_ficha({
        telefone: '11999998888',
        nome_completo: 'Ana Souza',
      })

      const esperado = new RegExp(`^${rotulo.replace(/[()]/g, '\\$&')}$`)
      expect(campo(rotulo)).toHaveTextContent(esperado)
    })

    it('does not copy the phone into the cell phone box', () => {
      render_ficha({ telefone: '11999998888' })

      expect(campo('Celular - Cell Phone')).not.toHaveTextContent('11999998888')
    })
  })

  describe('opcoes tipo radio', () => {
    function opcao(grupo: string, nome: string | RegExp) {
      return within(screen.getByRole('radiogroup', { name: grupo })).getByRole(
        'radio',
        { name: nome }
      )
    }
    function marcadas(grupo: string) {
      return within(screen.getByRole('radiogroup', { name: grupo }))
        .getAllByRole('radio')
        .filter(r => r.getAttribute('aria-checked') === 'true')
    }

    const DOC = 'Documento de identificação - Travel Document'
    const TRANSPORTE = 'Meio de transporte - Arriving by'
    const MOTIVO = 'Motivo da viagem - Purpose of trip'
    const GENERO = 'Gênero - Gender'

    it('lists all document type options', () => {
      render_ficha()

      const grupo = screen.getByRole('radiogroup', { name: DOC })
      expect(within(grupo).getAllByRole('radio')).toHaveLength(3)
      for (const nome of [
        'Identidade - Identity card',
        'Passaporte - Passport',
        'Certidão de Nasc. - Birth certificate',
      ]) {
        expect(opcao(DOC, nome)).toBeInTheDocument()
      }
    })

    it('marks RG as Identidade', () => {
      render_ficha({ tipo_documento: 'rg' })

      expect(opcao(DOC, /Identidade/)).toBeChecked()
      expect(marcadas(DOC)).toHaveLength(1)
    })

    it('marks Passaporte', () => {
      render_ficha({ tipo_documento: 'passaporte' })

      expect(opcao(DOC, /Passaporte/)).toBeChecked()
      expect(marcadas(DOC)).toHaveLength(1)
    })

    it('puts the CPF number in the CPF box and leaves the document number empty', () => {
      render_ficha({
        tipo_documento: 'cpf',
        numero_documento: '123.456.789-09',
      })

      expect(campo('CPF')).toHaveTextContent('123.456.789-09')
      expect(campo('Nº do documento - Document number')).toHaveTextContent(
        /^Nº do documento - Document number$/
      )
      expect(marcadas(DOC)).toHaveLength(0)
    })

    it('keeps the CPF box empty for non-CPF documents', () => {
      render_ficha({ tipo_documento: 'rg', numero_documento: '12.345.678-9' })

      expect(campo('CPF')).toHaveTextContent(/^CPF$/)
      expect(campo('Nº do documento - Document number')).toHaveTextContent(
        '12.345.678-9'
      )
    })

    it('marks the radio groups as read-only', () => {
      render_ficha()

      for (const grupo of screen.getAllByRole('radiogroup')) {
        expect(grupo).toHaveAttribute('aria-readonly', 'true')
      }
    })

    it('marks nothing when there is no document type', () => {
      render_ficha()

      expect(marcadas(DOC)).toHaveLength(0)
    })

    it('lists the gender options and marks Masc. / Fem.', () => {
      const { unmount } = render_ficha({ sexo: 'M' })
      expect(opcao(GENERO, /^Masc/)).toBeChecked()
      expect(opcao(GENERO, /^Fem/)).not.toBeChecked()
      unmount()

      render_ficha({ sexo: 'F' })
      expect(opcao(GENERO, /^Fem/)).toBeChecked()
      expect(opcao(GENERO, /^Masc/)).not.toBeChecked()
    })

    it('lists the 7 transport options in PT - EN', () => {
      render_ficha()

      const grupo = screen.getByRole('radiogroup', { name: TRANSPORTE })
      expect(within(grupo).getAllByRole('radio')).toHaveLength(7)
      for (const nome of [
        'Avião - Plane',
        'Ônibus - Bus',
        'Navio/Barco - Ship/Ferry Boat',
        'Automóvel - Car',
        'Moto - Motorcycle',
        'Trem - Train',
        'Outro - Other',
      ]) {
        expect(opcao(TRANSPORTE, nome)).toBeInTheDocument()
      }
    })

    it.each([
      ['Avião', 'Avião - Plane'],
      ['Ônibus', 'Ônibus - Bus'],
      ['Automóvel', 'Automóvel - Car'],
    ])('marks transport %s when the data matches', (valor, opcao_nome) => {
      render_ficha({ meio_transporte: valor })

      expect(opcao(TRANSPORTE, opcao_nome)).toBeChecked()
      expect(marcadas(TRANSPORTE)).toHaveLength(1)
    })

    it('lists the 9 purpose options in PT - EN', () => {
      render_ficha()

      const grupo = screen.getByRole('radiogroup', { name: MOTIVO })
      expect(within(grupo).getAllByRole('radio')).toHaveLength(9)
      for (const nome of [
        'Lazer/Férias - Leisure/Vacation',
        'Congresso/Feira - Convention - Fair',
        'Estudos/Cursos - Studies/Courses',
        'Saúde - Health',
        'Negócios - Business',
        'Parentes/amigos - Relatives/Friends',
        'Religião - Religion',
        'Compras - Shopping',
        'Outro - Other',
      ]) {
        expect(opcao(MOTIVO, nome)).toBeInTheDocument()
      }
    })

    it.each([
      ['Saúde', 'Saúde - Health'],
      ['Negócios', 'Negócios - Business'],
      ['Compras', 'Compras - Shopping'],
    ])('marks purpose %s when the data matches', (valor, opcao_nome) => {
      render_ficha({ motivo_viagem: valor })

      expect(opcao(MOTIVO, opcao_nome)).toBeChecked()
      expect(marcadas(MOTIVO)).toHaveLength(1)
    })

    it('marks nothing in transport and purpose when there is no data', () => {
      render_ficha()

      expect(marcadas(TRANSPORTE)).toHaveLength(0)
      expect(marcadas(MOTIVO)).toHaveLength(0)
    })
  })

  describe('caixa de uso do meio de hospedagem', () => {
    it('fills UH, check-in/out dates and companions from the reservation', () => {
      render_ficha()

      const caixa = screen.getByRole('group', {
        name: 'PARA USO DO MEIO DE HOSPEDAGEM',
      })
      expect(
        within(caixa).getByRole('group', { name: 'UH nº - Room' })
      ).toHaveTextContent('102')
      expect(
        within(caixa).getByRole('group', { name: 'Check-in' })
      ).toHaveTextContent('01/12/2026')
      expect(
        within(caixa).getByRole('group', { name: 'Check-out' })
      ).toHaveTextContent('03/12/2026')
      expect(
        within(caixa).getByRole('group', {
          name: 'Acompanhantes nº - Companions',
        })
      ).toHaveTextContent('3')
    })

    it('prints hours and registry as empty boxes', () => {
      render_ficha()

      const caixa = screen.getByRole('group', {
        name: 'PARA USO DO MEIO DE HOSPEDAGEM',
      })
      expect(
        within(caixa).getAllByRole('group', { name: 'Hora - Time' })
      ).toHaveLength(2)
      for (const nome of ['Registro - Record']) {
        expect(
          within(caixa).getByRole('group', { name: nome })
        ).toHaveTextContent(new RegExp(`^${nome}$`))
      }
    })

    it('prints the reservation code in the FNRH nº box', () => {
      render_ficha()

      const caixa = screen.getByRole('group', {
        name: 'PARA USO DO MEIO DE HOSPEDAGEM',
      })
      expect(
        within(caixa).getByRole('group', { name: 'FNRH nº' })
      ).toHaveTextContent('RES-0102')
    })

    it('renders no reference to Embratur', () => {
      const { container } = render_ficha()

      expect(container).not.toHaveTextContent(/embratur/i)
      expect(
        screen.queryByRole('group', { name: /embratur/i })
      ).not.toBeInTheDocument()
    })

    it('uses the second guest data on the second sheet only', () => {
      render_ficha(
        { nome_completo: 'Ana Souza' },
        {
          indice: 1,
          extras: [make_hospede(2, { nome_completo: 'Carlos Lima' })],
        }
      )

      expect(campo('Nome completo - Full name')).toHaveTextContent(
        'Carlos Lima'
      )
      expect(screen.queryByText('Ana Souza')).toBeNull()
    })
  })

  describe('ajuste em uma unica pagina A4 (estrutura)', () => {
    it('does not use the ui Table (no p-4 cell padding)', () => {
      const { container } = render_ficha({ nome_completo: 'Ana' })

      expect(container.querySelector('table, td, th')).toBeNull()
      expect(container.innerHTML).not.toMatch(/\bp-4\b/)
    })

    it('keeps the page-break class on the article and avoids breaking inside it', () => {
      render_ficha()

      const artigo = screen.getByRole('article')
      expect(artigo).toHaveClass('break-after-page')
      expect(artigo).toHaveClass('break-inside-avoid')
    })

    it('removes the trailing page break on the last sheet', () => {
      render_ficha()

      expect(screen.getByRole('article')).toHaveClass('last:break-after-auto')
    })

    it('caps the sheet height to one A4 page when printing', () => {
      render_ficha()

      const classes = screen.getByRole('article').className
      expect(classes).toMatch(
        /print:h-\[[^\]]*(mm|vh)\]|print:max-h-\[[^\]]*mm\]/
      )
      expect(classes).toMatch(/print:overflow-hidden/)
      expect(classes).not.toMatch(/print:min-h-\[?(?!0)/)
      expect(classes).not.toMatch(/(^|\s)min-h-\[297mm\](?!.*print:min-h-0)/)
    })

    it('does not add its own page margin when printing (page margin comes from @page)', () => {
      render_ficha()

      expect(screen.getByRole('article').className).toMatch(/print:p-0/)
    })
  })
})
