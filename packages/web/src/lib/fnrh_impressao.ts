import type {
  FichaFnrh,
  HotelConfiguracaoDTO,
  Reserva,
  ReservaHospede,
} from '@hotelmind/contracts'
import type {
  EstadoImagem,
  FichaImpressao,
  MarcaHotel,
} from '@/types/fnrh_impressao'

export const LOGO_ALT_PADRAO = 'Logotipo do hotel'

const DATA_ISO_REGEX = /^(\d{4})-(\d{2})-(\d{2})/

export const OPCOES_DOCUMENTO = [
  'Identidade - Identity card',
  'Passaporte - Passport',
  'Certidão de Nasc. - Birth certificate',
] as const

export const OPCOES_GENERO = ['Masc. - Male', 'Fem. - Female'] as const

export const OPCOES_TRANSPORTE = [
  'Avião - Plane',
  'Ônibus - Bus',
  'Navio/Barco - Ship/Ferry Boat',
  'Automóvel - Car',
  'Moto - Motorcycle',
  'Trem - Train',
  'Outro - Other',
] as const

export const OPCOES_MOTIVO = [
  'Lazer/Férias - Leisure/Vacation',
  'Congresso/Feira - Convention - Fair',
  'Estudos/Cursos - Studies/Courses',
  'Saúde - Health',
  'Negócios - Business',
  'Parentes/amigos - Relatives/Friends',
  'Religião - Religion',
  'Compras - Shopping',
  'Outro - Other',
] as const

const DOCUMENTO_POR_TIPO: Partial<
  Record<NonNullable<FichaFnrh['tipo_documento']>, string>
> = {
  rg: OPCOES_DOCUMENTO[0],
  passaporte: OPCOES_DOCUMENTO[1],
}

/** Valores salvos pelos formulários que não coincidem com o rótulo do modelo. */
const ALIAS_GENERO: Record<string, string> = {
  m: OPCOES_GENERO[0],
  masculino: OPCOES_GENERO[0],
  f: OPCOES_GENERO[1],
  feminino: OPCOES_GENERO[1],
}

const ALIAS_TRANSPORTE: Record<string, string> = {
  embarcacao: OPCOES_TRANSPORTE[2],
  navio: OPCOES_TRANSPORTE[2],
  barco: OPCOES_TRANSPORTE[2],
}

const ALIAS_MOTIVO: Record<string, string> = {
  'negocios/trabalho': OPCOES_MOTIVO[4],
  trabalho: OPCOES_MOTIVO[4],
  'saude/tratamento': OPCOES_MOTIVO[3],
  'visita a parentes': OPCOES_MOTIVO[5],
  parentes: OPCOES_MOTIVO[5],
  amigos: OPCOES_MOTIVO[5],
}

export function rota_impressao_fnrh(reserva_id: string): string {
  return `/reservas/${reserva_id}/fnrh/impressao`
}

function aparar(valor: string | null | undefined): string {
  return valor?.trim() ?? ''
}

function formatar_data_iso(valor: string | null | undefined): string {
  const partes = DATA_ISO_REGEX.exec(valor ?? '')
  if (!partes) return ''
  return `${partes[3]}/${partes[2]}/${partes[1]}`
}

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Marca a opção cujo rótulo completo, parte em português ou alias coincide
 * (sem diferenciar maiúsculas, acentos e espaços ao redor de "/").
 */
function resolver_opcao(
  valor: string | null | undefined,
  opcoes: readonly string[],
  alias: Record<string, string> = {}
): string {
  const alvo = normalizar(valor ?? '')
  if (!alvo) return ''
  return (
    opcoes.find(
      opcao =>
        normalizar(opcao) === alvo || normalizar(opcao.split(' - ')[0]) === alvo
    ) ??
    alias[alvo] ??
    ''
  )
}

function montar_residencia(hospede: ReservaHospede): string {
  return [hospede.logradouro, hospede.complemento, hospede.bairro]
    .map(aparar)
    .filter(Boolean)
    .join(', ')
}

export function montar_fichas_impressao(reserva: Reserva): FichaImpressao[] {
  const hospedes = [...(reserva.hospedes ?? [])].sort(
    (a, b) => a.posicao - b.posicao
  )
  const acompanhantes =
    (reserva.quantidade_adultos ?? 0) + (reserva.quantidade_criancas ?? 0)

  return hospedes.map((hospede, indice) => {
    const eh_cpf = hospede.tipo_documento === 'cpf'
    const numero_documento = aparar(hospede.numero_documento)
    return {
      // Virtual positions (Rev. 1) have id null: fall back to the position.
      chave: hospede.id ?? `posicao-${hospede.posicao}`,
      ordem: indice + 1,
      total: hospedes.length,
      nome: aparar(hospede.nome_completo),
      nascimento: formatar_data_iso(hospede.data_nascimento),
      nacionalidade: aparar(hospede.nacionalidade),
      profissao: aparar(hospede.profissao),
      cpf: eh_cpf ? numero_documento : '',
      numero_documento: eh_cpf ? '' : numero_documento,
      telefone: aparar(hospede.telefone),
      email: aparar(hospede.email),
      residencia: montar_residencia(hospede),
      numero: aparar(hospede.numero_endereco),
      cidade: aparar(hospede.cidade),
      estado: aparar(hospede.estado),
      cep: aparar(hospede.cep),
      pais: aparar(hospede.pais_residencia),
      documento: hospede.tipo_documento
        ? (DOCUMENTO_POR_TIPO[hospede.tipo_documento] ?? '')
        : '',
      genero: resolver_opcao(hospede.sexo, OPCOES_GENERO, ALIAS_GENERO),
      transporte: resolver_opcao(
        hospede.meio_transporte,
        OPCOES_TRANSPORTE,
        ALIAS_TRANSPORTE
      ),
      motivo: resolver_opcao(
        hospede.motivo_viagem,
        OPCOES_MOTIVO,
        ALIAS_MOTIVO
      ),
      uh: aparar(reserva.quarto?.identificacao),
      codigo_reserva: aparar(reserva.codigo),
      check_in: formatar_data_iso(reserva.check_in),
      check_out: formatar_data_iso(reserva.check_out),
      acompanhantes: acompanhantes > 0 ? String(acompanhantes) : '',
    }
  })
}

export function nome_exibicao_hotel(
  config: HotelConfiguracaoDTO | null | undefined
): string | null {
  if (!config) return null
  return aparar(config.nome_fantasia) || aparar(config.nome_hotel) || null
}

export function resolver_marca_hotel({
  logo_src,
  nome_hotel,
  estado_imagem,
}: {
  logo_src: string | null
  nome_hotel: string | null
  estado_imagem: EstadoImagem
}): MarcaHotel | null {
  if (logo_src && estado_imagem !== 'falhou') {
    return { tipo: 'logo', src: logo_src, alt: nome_hotel ?? LOGO_ALT_PADRAO }
  }
  if (nome_hotel) return { tipo: 'nome', texto: nome_hotel }
  return null
}
