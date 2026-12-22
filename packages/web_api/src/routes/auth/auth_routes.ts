import {
  InvalidCredentialsError,
  UserNotFoundError,
} from '@/core/errors/authentication_error'
import { DescontoAttemptsExceededError } from '@/core/errors/desconto_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import {
  GroupRepository,
  HotelRepository,
  UserRepository,
} from '@/core/repositories'
import { DescontoAuthorizationService } from '@/core/services/desconto_authorization_service'
import { AuthorizeDescontoUseCase } from '@/core/usecases/auth/authorize_desconto_use_case'
import { LoginUseCase } from '@/core/usecases/auth/login_use_case'
import { ResolveDescontoPolicyUseCase } from '@/core/usecases/auth/resolve_desconto_policy_use_case'
import { ResolveUserFuncaoUseCase } from '@/core/usecases/auth/resolve_user_funcao_use_case'
import { parse_group_ids } from '@/core/utils/parse_group_ids'
import { BcryptPasswordHasher } from '@/lib/bcrypt_password_hasher'
import { JwtTokenSigner } from '@/lib/jwt_token_signer'
import { db } from '@/lib/prisma'
import {
  desconto_authorization_body_schema,
  desconto_authorization_response_schema,
} from '@/schemas/auth/desconto_authorization_schema'
import {
  login_body_schema,
  login_error_schema,
  login_response_schema,
  me_response_schema,
} from '@/schemas/auth/login_schema'
import { logout_response_schema } from '@/schemas/auth/logout_schema'
import type { FastifyTypedInstance } from '@/types/fastify'

/** A sessão expira 1 hora após o login, mesmo em uso. */
const SESSAO_DURACAO_SEGUNDOS = 60 * 60

export async function auth_routes(app: FastifyTypedInstance) {
  const userRepo = new UserRepository(db)
  const hotelRepo = new HotelRepository(db)

  const groupRepo = new GroupRepository(db)
  const resolve_funcao = new ResolveUserFuncaoUseCase(groupRepo)
  const resolve_policy = new ResolveDescontoPolicyUseCase(groupRepo, userRepo)

  const login_use_case = new LoginUseCase(
    userRepo,
    hotelRepo,
    new BcryptPasswordHasher(),
    groupRepo,
    resolve_policy
  )
  const authorize_desconto_use_case = new AuthorizeDescontoUseCase(
    userRepo,
    resolve_policy,
    new BcryptPasswordHasher(),
    new DescontoAuthorizationService(new JwtTokenSigner(app.jwt))
  )

  app.get(
    '/auth/me',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Auth'],
        summary: 'Retorna sessão ativa com os IDs de rotas do usuário',
        response: {
          200: me_response_schema,
          401: login_error_schema,
        },
      },
    },
    async (request, reply) => {
      const { email, hotelId, suporte } = request.user

      const user = await userRepo.findByEmail(email)
      if (!user)
        return reply.status(401).send({ message: 'Usuário não encontrado.' })

      const hotel = await hotelRepo.findById(hotelId)
      if (!hotel)
        return reply.status(401).send({ message: 'Hotel não encontrado.' })

      const rota_ids = await groupRepo.listRouteIds(
        hotelId,
        parse_group_ids(user.grupos_ids)
      )

      const policy = await resolve_policy.execute({
        hotel_id: hotelId,
        user_id: user.id,
      })

      return reply.status(200).send({
        user: {
          id: user.id,
          nome_completo: user.nome_completo,
          email: user.email,
          hotel_id: user.hotel_id,
          grupos_ids: user.grupos_ids,
          funcao: await resolve_funcao.execute(hotelId, user.grupos_ids),
          ...policy,
        },
        hotel: {
          id: hotel.id,
          nome_hotel: hotel.nome_hotel,
          nome_fantasia: hotel.nome_fantasia,
          cnpj: hotel.cnpj,
        },
        rota_ids,
        ...(suporte
          ? { suporte: { administrador_nome: suporte.administratorNome } }
          : {}),
      })
    }
  )

  app.post(
    '/auth/login',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Autenticar usuário',
        body: login_body_schema,
        response: {
          200: login_response_schema,
          401: login_error_schema,
          500: login_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { user, hotel, rota_ids, policy } = await login_use_case.execute(
          request.body
        )

        const token = app.jwt.sign(
          {
            sub: user.id,
            user: {
              hotelId: hotel.id,
              nomecompleto: user.nome_completo,
              email: user.email,
            },
          },
          { expiresIn: SESSAO_DURACAO_SEGUNDOS }
        )

        reply.setCookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: SESSAO_DURACAO_SEGUNDOS,
        })

        return reply.status(200).send({
          user: {
            id: user.id,
            nome_completo: user.nome_completo,
            email: user.email,
            hotel_id: user.hotel_id,
            grupos_ids: user.grupos_ids,
            funcao: await resolve_funcao.execute(hotel.id, user.grupos_ids),
            ...policy,
          },
          hotel: {
            id: hotel.id,
            nome_hotel: hotel.nome_hotel,
            nome_fantasia: hotel.nome_fantasia,
            cnpj: hotel.cnpj,
          },
          message: user.first_name
            ? `Seja bem-vindo, ${user.first_name}!`
            : 'Bem-vindo!',
          rota_ids,
        })
      } catch (error) {
        if (
          error instanceof UserNotFoundError ||
          error instanceof InvalidCredentialsError
        ) {
          return reply.status(401).send({ message: 'Credenciais inválidas' })
        }

        return reply.status(500).send({ message: 'Erro interno do servidor' })
      }
    }
  )

  app.post(
    '/auth/autorizacoes-desconto',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Auth'],
        summary:
          'Autorizar desconto acima do limite com senha de usuário master',
        body: desconto_authorization_body_schema,
        response: {
          200: desconto_authorization_response_schema,
          401: login_error_schema,
          404: login_error_schema,
          422: login_error_schema,
          429: login_error_schema,
        },
      },
    },
    async (request, reply) => {
      try {
        const { hotelId, userId } = request.user
        const result = await authorize_desconto_use_case.execute({
          hotel_id: hotelId,
          requester_id: userId,
          usuario_master_id: request.body.usuario_master_id,
          senha: request.body.senha,
        })
        return reply.status(200).send(result)
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          // 422: o 401 é reservado para sessão expirada no front-end
          return reply.status(422).send({ message: 'Senha inválida.' })
        }
        if (error instanceof UsuarioNotFoundError) {
          return reply
            .status(404)
            .send({ message: 'Usuário master não encontrado.' })
        }
        if (error instanceof DescontoAttemptsExceededError) {
          return reply.status(429).send({ message: error.message })
        }
        throw error
      }
    }
  )

  app.post(
    '/auth/logout',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['Auth'],
        summary: 'Encerrar sessão',
        response: {
          200: logout_response_schema,
          401: login_error_schema,
        },
      },
    },
    async (_request, reply) => {
      reply.clearCookie('token', { path: '/' })
      return reply
        .status(200)
        .send({ message: 'Logout realizado com sucesso.' })
    }
  )
}
