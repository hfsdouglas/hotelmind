import type { Address } from '@/core/entities/address'
import type { User } from '@/core/entities/user'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export interface CreateUserData {
  nome_completo: string
  email: string
  senha?: string
  nascimento: Date
  genero: string
  celular: string
  cpf: string
  /** `undefined` keeps the saved address, `null` removes it. */
  endereco?: Address | null
}

export type UpdateUserData = Partial<CreateUserData>

export interface IUserRepository {
  list(params: PaginationInput): Promise<PaginatedResult<User>>
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  create(data: CreateUserData): Promise<User>
  update(id: string, data: UpdateUserData): Promise<User>
  delete(id: string): Promise<void>
}
