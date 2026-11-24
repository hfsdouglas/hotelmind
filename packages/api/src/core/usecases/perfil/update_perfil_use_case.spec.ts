import { beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import {
  AlteracaoSenhaEmSuporteError,
  AvatarInvalidoError,
  NovaSenhaIgualAtualError,
  SenhaAtualIncorretaError,
} from '@/core/errors/perfil_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import { UpdatePerfilUseCase } from './update_perfil_use_case'

const HOTEL_A = 'hotel-A'
const HOTEL_B = 'hotel-B'
const OLD_AVATAR = 'data:image/png;base64,AAAA'
const MSG_FORMATO = 'Formato inválido. Use PNG, JPEG ou WEBP.'
const MSG_TAMANHO = 'A foto deve ter no máximo 1 MB.'
const MAX_BYTES = 1_048_576

const fake_hasher: IPasswordHasher = {
  compare: async (plain, hashed) => plain === hashed,
}

function data_url(mime: string, bytes: number): string {
  return `data:${mime};base64,${Buffer.alloc(bytes, 1).toString('base64')}`
}

function make_user(
  id: string,
  hotel_id: string,
  senha: string,
  avatar: string | null
) {
  return new User({
    id,
    hotel_id,
    nome_completo: `Nome ${id}`,
    email: `${id}@test.com`,
    senha,
    nascimento: new Date('1990-01-01'),
    genero: 'Feminino',
    celular: '11999999999',
    cpf: `cpf-${id}`,
    avatar,
  })
}

describe('UpdatePerfilUseCase', () => {
  let repo: InMemoryUserRepository
  let sut: UpdatePerfilUseCase

  async function stored(id: string, hotel_id: string): Promise<User> {
    const user = await repo.findById(id, hotel_id)
    if (!user) throw new Error('seed missing')
    return user
  }

  beforeEach(() => {
    repo = new InMemoryUserRepository()
    sut = new UpdatePerfilUseCase(repo, fake_hasher)
    repo.seed(make_user('user-a', HOTEL_A, 'senha-atual-1', OLD_AVATAR))
    repo.seed(make_user('user-b', HOTEL_B, 'senha-b-1234', OLD_AVATAR))
  })

  describe('avatar', () => {
    it.each([
      'image/png',
      'image/jpeg',
      'image/webp',
    ])('sets a valid %s data URL and returns the Perfil', async mime => {
      const avatar = data_url(mime, 100)

      const perfil = await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar,
      })

      expect(perfil).toEqual({
        id: 'user-a',
        nome_completo: 'Nome user-a',
        email: 'user-a@test.com',
        avatar,
      })
      expect((await stored('user-a', HOTEL_A)).avatar).toBe(avatar)
    })

    it('removes the avatar when null is sent', async () => {
      const perfil = await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar: null,
      })

      expect(perfil.avatar).toBeNull()
      expect((await stored('user-a', HOTEL_A)).avatar).toBeNull()
    })

    it('keeps the current avatar when avatar is omitted', async () => {
      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        senhaAtual: 'senha-atual-1',
        novaSenha: 'outra-senha-9',
      })

      expect((await stored('user-a', HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it.each([
      ['gif', data_url('image/gif', 10)],
      ['svg', data_url('image/svg+xml', 10)],
      ['a non data URL string', 'https://example.com/foto.png'],
    ])('rejects %s with the format message and writes nothing', async (_n, avatar) => {
      const promise = sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar,
      })

      await expect(promise).rejects.toThrow(AvatarInvalidoError)
      await expect(promise).rejects.toThrow(MSG_FORMATO)
      expect((await stored('user-a', HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it('accepts an image of exactly 1,048,576 decoded bytes', async () => {
      const avatar = data_url('image/png', MAX_BYTES)

      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar,
      })

      expect((await stored('user-a', HOTEL_A)).avatar).toBe(avatar)
    })

    it('rejects an image of 1,048,577 decoded bytes and writes nothing', async () => {
      const promise = sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar: data_url('image/png', MAX_BYTES + 1),
      })

      await expect(promise).rejects.toThrow(AvatarInvalidoError)
      await expect(promise).rejects.toThrow(MSG_TAMANHO)
      expect((await stored('user-a', HOTEL_A)).avatar).toBe(OLD_AVATAR)
    })

    it('does not call update on validation error', async () => {
      const spy = vi.spyOn(repo, 'update')

      await expect(
        sut.execute({
          userId: 'user-a',
          hotelId: HOTEL_A,
          emSuporte: false,
          avatar: data_url('image/gif', 10),
        })
      ).rejects.toThrow(AvatarInvalidoError)

      expect(spy).not.toHaveBeenCalled()
    })

    it('throws UsuarioNotFoundError for a user of another hotel and leaves it unchanged', async () => {
      await expect(
        sut.execute({
          userId: 'user-b',
          hotelId: HOTEL_A,
          emSuporte: false,
          avatar: data_url('image/png', 10),
        })
      ).rejects.toThrow(UsuarioNotFoundError)

      expect((await stored('user-b', HOTEL_B)).avatar).toBe(OLD_AVATAR)
    })

    it('updating user A never changes user B', async () => {
      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar: null,
      })

      const b = await stored('user-b', HOTEL_B)
      expect(b.avatar).toBe(OLD_AVATAR)
      expect(b.senha).toBe('senha-b-1234')
    })
  })

  describe('password', () => {
    it('stores the new password when the current one is correct', async () => {
      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        senhaAtual: 'senha-atual-1',
        novaSenha: 'NovaSenha123',
      })

      expect((await stored('user-a', HOTEL_A)).senha).toBe('NovaSenha123')
    })

    it('rejects a wrong current password and changes neither password nor avatar', async () => {
      await expect(
        sut.execute({
          userId: 'user-a',
          hotelId: HOTEL_A,
          emSuporte: false,
          avatar: null,
          senhaAtual: 'errada-errada',
          novaSenha: 'NovaSenha123',
        })
      ).rejects.toThrow(SenhaAtualIncorretaError)

      const user = await stored('user-a', HOTEL_A)
      expect(user.senha).toBe('senha-atual-1')
      expect(user.avatar).toBe(OLD_AVATAR)
    })

    it('rejects a new password equal to the current one', async () => {
      await expect(
        sut.execute({
          userId: 'user-a',
          hotelId: HOTEL_A,
          emSuporte: false,
          senhaAtual: 'senha-atual-1',
          novaSenha: 'senha-atual-1',
        })
      ).rejects.toThrow(NovaSenhaIgualAtualError)

      expect((await stored('user-a', HOTEL_A)).senha).toBe('senha-atual-1')
    })

    it('does not change the password nor the avatar when a valid password comes with an invalid avatar', async () => {
      await expect(
        sut.execute({
          userId: 'user-a',
          hotelId: HOTEL_A,
          emSuporte: false,
          avatar: data_url('image/gif', 10),
          senhaAtual: 'senha-atual-1',
          novaSenha: 'NovaSenha123',
        })
      ).rejects.toThrow(AvatarInvalidoError)

      const user = await stored('user-a', HOTEL_A)
      expect(user.senha).toBe('senha-atual-1')
      expect(user.avatar).toBe(OLD_AVATAR)
    })

    it('changes password and avatar together in a single write', async () => {
      const spy = vi.spyOn(repo, 'update')
      const avatar = data_url('image/webp', 50)

      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        avatar,
        senhaAtual: 'senha-atual-1',
        novaSenha: 'NovaSenha123',
      })

      expect(spy).toHaveBeenCalledTimes(1)
      const user = await stored('user-a', HOTEL_A)
      expect(user.senha).toBe('NovaSenha123')
      expect(user.avatar).toBe(avatar)
    })

    it('blocks password change in a support session', async () => {
      await expect(
        sut.execute({
          userId: 'user-a',
          hotelId: HOTEL_A,
          emSuporte: true,
          senhaAtual: 'senha-atual-1',
          novaSenha: 'NovaSenha123',
        })
      ).rejects.toThrow(AlteracaoSenhaEmSuporteError)

      expect((await stored('user-a', HOTEL_A)).senha).toBe('senha-atual-1')
    })

    it('allows avatar-only change in a support session', async () => {
      const avatar = data_url('image/png', 20)

      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: true,
        avatar,
      })

      expect((await stored('user-a', HOTEL_A)).avatar).toBe(avatar)
    })

    it('changing the password of user A never changes user B', async () => {
      await sut.execute({
        userId: 'user-a',
        hotelId: HOTEL_A,
        emSuporte: false,
        senhaAtual: 'senha-atual-1',
        novaSenha: 'NovaSenha123',
      })

      expect((await stored('user-b', HOTEL_B)).senha).toBe('senha-b-1234')
    })
  })
})
