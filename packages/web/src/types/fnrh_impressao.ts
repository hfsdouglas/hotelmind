export type MarcaHotel =
  | { tipo: 'logo'; src: string; alt: string }
  | { tipo: 'nome'; texto: string }

export interface FichaImpressao {
  chave: string
  ordem: number
  total: number
  nome: string
  nascimento: string
  nacionalidade: string
  profissao: string
  /** Preenchido só quando tipo_documento é 'cpf'; nesse caso numero_documento fica vazio. */
  cpf: string
  numero_documento: string
  telefone: string
  email: string
  residencia: string
  numero: string
  cidade: string
  estado: string
  cep: string
  pais: string
  /** Rótulo completo da opção marcada em cada lista; vazio quando nenhuma. */
  documento: string
  genero: string
  transporte: string
  motivo: string
  uh: string
  /** Código da reserva, impresso no quadro "FNRH nº". */
  codigo_reserva: string
  check_in: string
  check_out: string
  acompanhantes: string
}

export type EstadoFichasImpressao =
  | { tipo: 'carregando' }
  | { tipo: 'nao_encontrada' }
  | { tipo: 'sem_fichas' }
  | { tipo: 'erro' }
  | {
      tipo: 'pronta'
      reserva_codigo: string
      fichas: FichaImpressao[]
      logo_src: string | null
      nome_hotel: string | null
    }

export type EstadoImagem = 'ausente' | 'carregando' | 'carregada' | 'falhou'
