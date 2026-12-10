import { GroupValidationError } from '@/core/errors/group_validation_error'

export interface GrupoProps {
  id: string
  hotel_id: string
  grupo: string
  descricao: string | null
  status: string
  master: string
  /** Percentual 0..100 with up to 2 decimals. Accepts Prisma Decimal. */
  limite_desconto?: number | { toString(): string }
  permite_desconto_ilimitado?: boolean
  created_at: Date
  updated_at: Date
}

export class Grupo {
  readonly id: string
  readonly hotel_id: string
  readonly grupo: string
  readonly descricao: string | null
  readonly status: string
  readonly master: string
  readonly limite_desconto: number
  readonly permite_desconto_ilimitado: boolean
  readonly created_at: Date
  readonly updated_at: Date

  constructor(props: GrupoProps) {
    const limite = Number(props.limite_desconto ?? 0)
    if (!Number.isFinite(limite) || limite < 0 || limite > 100) {
      throw new GroupValidationError(
        'O limite de desconto deve estar entre 0 e 100.'
      )
    }
    if (Math.abs(Math.round(limite * 100) - limite * 100) > 1e-6) {
      throw new GroupValidationError(
        'O limite de desconto aceita no máximo 2 casas decimais.'
      )
    }

    this.id = props.id
    this.hotel_id = props.hotel_id
    this.grupo = props.grupo
    this.descricao = props.descricao
    this.status = props.status
    this.master = props.master
    this.limite_desconto = limite
    this.permite_desconto_ilimitado = props.permite_desconto_ilimitado ?? false
    this.created_at = props.created_at
    this.updated_at = props.updated_at
  }

  get is_ativo(): boolean {
    return this.status === 'S'
  }

  get is_master(): boolean {
    return this.master === 'S'
  }

  static create(props: GrupoProps): Grupo {
    return new Grupo(props)
  }
}
