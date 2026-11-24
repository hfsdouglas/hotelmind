import { beforeEach, describe, expect, it } from 'vitest'
import { User } from '@/core/entities/user'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { GetPerfilUseCase } from './get_perfil_use_case'

const HOTEL_A = 'hotel-A'
const HOTEL_B = 'hotel-B'

function make_user(id: string, hotel_id: string, avatar: string | null = null) {
  return new User({
    id,
    hotel_id,
    nome_completo: `Nome ${id}`,
    email: `${id}@test.com`,
    senha: 'hashed',
    nascimento: new Date('1990-01-01'),
    genero: 'Feminino',
    celular: '11999999999',
    cpf: `cpf-${id}`,
    grupos_ids: 'g1',
    avatar,
  })
}

describe('GetPerfilUseCase', () => {
  let repo: InMemoryUserRepository
  let sut: GetPerfilUseCase

  beforeEach(() => {
    repo = new InMemoryUserRepository()
    sut = new GetPerfilUseCase(repo)
    repo.seed(make_user('user-a', HOTEL_A, 'data:image/png;base64,AAAA'))
    repo.seed(make_user('user-b', HOTEL_B))
  })

  it('returns only id, nome_completo, email and avatar', async () => {
    const perfil = await sut.execute('user-a', HOTEL_A)

    expect(perfil).toEqual({
      id: 'user-a',
      nome_completo: 'Nome user-a',
      email: 'user-a@test.com',
      avatar: 'data:image/png;base64,AAAA',
    })
    expect(perfil).not.toHaveProperty('senha')
    expect(perfil).not.toHaveProperty('cpf')
    expect(perfil).not.toHaveProperty('grupos_ids')
  })

  it('returns avatar null when the user has no photo', async () => {
    const perfil = await sut.execute('user-b', HOTEL_B)
    expect(perfil.avatar).toBeNull()
  })

  it('throws UsuarioNotFoundError when the user belongs to another hotel', async () => {
    await expect(sut.execute('user-b', HOTEL_A)).rejects.toThrow(
      UsuarioNotFoundError
    )
  })

  it('throws UsuarioNotFoundError when the user does not exist', async () => {
    await expect(sut.execute('ghost', HOTEL_A)).rejects.toThrow(
      UsuarioNotFoundError
    )
  })
})
