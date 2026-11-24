import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import { perfil_fixture } from '@/mocks/perfil/perfil_handlers'
import { server } from '@/mocks/server'
import { stub_image_loaded } from '@/tests/utils/stub_image_loaded'
import { PerfilForm } from './perfil_form'

const PUT_URL = 'http://localhost:3000/perfil'
const AVATAR = 'data:image/png;base64,AAAA'

let clearSession: ReturnType<typeof vi.fn>

function renderForm(
  options: {
    avatar?: string | null
    suporte?: { administrador_nome: string }
  } = {}
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const perfil = { ...perfil_fixture, avatar: options.avatar ?? null }
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider
        value={{
          session: {
            user: {
              id: 'user-1',
              nome_completo: 'Test User',
              email: 'test@example.com',
              hotel_id: 'hotel-1',
            },
            hotel: {
              id: 'hotel-1',
              nome_hotel: 'Hotel Teste LTDA',
              nome_fantasia: 'Hotel Teste',
              cnpj: '00000000000191',
            },
            rotas: [],
            suporte: options.suporte,
          },
          setSession: vi.fn(),
          clearSession,
          isAuthenticated: true,
        }}
      >
        <MemoryRouter>
          <PerfilForm perfil={perfil} />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  )
}

function capture_put(status = 200) {
  const bodies: Record<string, unknown>[] = []
  server.use(
    http.put(PUT_URL, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>)
      if (status !== 200) {
        return HttpResponse.json({ message: 'boom' }, { status })
      }
      return HttpResponse.json({ ...perfil_fixture, avatar: AVATAR })
    })
  )
  return bodies
}

const file_input = () =>
  document.querySelector('input[type="file"]') as HTMLElement
const salvar = () => screen.getByRole('button', { name: 'Salvar' })
const png = () =>
  new File([new Uint8Array(512)], 'f.png', { type: 'image/png' })

async function fill_senha(
  user: ReturnType<typeof userEvent.setup>,
  values: { atual?: string; nova?: string; confirmacao?: string }
) {
  if (values.atual)
    await user.type(screen.getByLabelText('Senha atual'), values.atual)
  if (values.nova)
    await user.type(screen.getByLabelText('Nova senha'), values.nova)
  if (values.confirmacao)
    await user.type(
      screen.getByLabelText('Confirmar nova senha'),
      values.confirmacao
    )
}

describe('PerfilForm', () => {
  beforeEach(() => {
    clearSession = vi.fn()
    stub_image_loaded()
    vi.spyOn(toast, 'success').mockImplementation(() => 'id')
    vi.spyOn(toast, 'error').mockImplementation(() => 'id')
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('photo', () => {
    it('enables "Salvar" after choosing a PNG and sends only { avatar }', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()
      expect(salvar()).toBeDisabled()

      await user.upload(file_input(), png())
      await waitFor(() => expect(salvar()).toBeEnabled())
      await user.click(salvar())

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          'Perfil atualizado com sucesso.'
        )
      )
      expect(bodies).toHaveLength(1)
      expect(Object.keys(bodies[0])).toEqual(['avatar'])
      expect(bodies[0].avatar).toMatch(/^data:image\/png;base64,/)
    })

    it('sends { avatar: null } after removing the photo', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm({ avatar: AVATAR })

      await user.click(
        await screen.findByRole('button', { name: 'Remover foto' })
      )
      await user.click(salvar())

      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0]).toEqual({ avatar: null })
    })

    it('shows the generic error toast on 5xx and keeps the preview', async () => {
      capture_put(500)
      const user = userEvent.setup()
      renderForm()

      await user.upload(file_input(), png())
      await waitFor(() => expect(salvar()).toBeEnabled())
      await user.click(salvar())

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          'Não foi possível atualizar o perfil.'
        )
      )
      expect(screen.getByRole('img')).toHaveAttribute(
        'src',
        expect.stringMatching(/^data:image\/png/)
      )
    })

    it('disables "Salvar" while the request is pending', async () => {
      let release = () => {}
      const gate = new Promise<void>(resolve => {
        release = resolve
      })
      server.use(
        http.put(PUT_URL, async () => {
          await gate
          return HttpResponse.json({ ...perfil_fixture, avatar: AVATAR })
        })
      )
      const user = userEvent.setup()
      renderForm()
      await user.upload(file_input(), png())
      await waitFor(() => expect(salvar()).toBeEnabled())

      await user.click(salvar())

      await waitFor(() => expect(salvar()).toBeDisabled())
      release()
      await waitFor(() => expect(toast.success).toHaveBeenCalled())
    })

    it('does not send anything when the file is above 1 MB', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()

      await user.upload(
        file_input(),
        new File([new Uint8Array(1_048_577)], 'g.png', { type: 'image/png' })
      )

      expect(
        await screen.findByText('A foto deve ter no máximo 1 MB.')
      ).toBeInTheDocument()
      expect(salvar()).toBeDisabled()
      expect(bodies).toHaveLength(0)
    })
  })

  describe('password', () => {
    it('renders the three masked password fields', () => {
      renderForm()

      for (const label of [
        'Senha atual',
        'Nova senha',
        'Confirmar nova senha',
      ]) {
        expect(screen.getByLabelText(label)).toHaveAttribute('type', 'password')
      }
    })

    it('requires all three fields when only "Nova senha" is filled', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()

      await fill_senha(user, { nova: 'NovaSenha123' })
      await user.click(salvar())

      expect(
        await screen.findByText('Informe a senha atual.')
      ).toBeInTheDocument()
      expect(screen.getByText('Confirme a nova senha.')).toBeInTheDocument()
      expect(bodies).toHaveLength(0)
    })

    it('rejects a new password with 7 characters', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()

      await fill_senha(user, {
        atual: 'senha1234',
        nova: '1234567',
        confirmacao: '1234567',
      })
      await user.click(salvar())

      expect(
        await screen.findByText('A nova senha deve ter no mínimo 8 caracteres.')
      ).toBeInTheDocument()
      expect(bodies).toHaveLength(0)
    })

    it('rejects a confirmation that differs from the new password', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()

      await fill_senha(user, {
        atual: 'senha1234',
        nova: 'NovaSenha123',
        confirmacao: 'OutraSenha123',
      })
      await user.click(salvar())

      expect(
        await screen.findByText('As senhas não conferem.')
      ).toBeInTheDocument()
      expect(bodies).toHaveLength(0)
    })

    it('sends the trio only, clears the fields and toasts on success', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm()

      await fill_senha(user, {
        atual: 'senha1234',
        nova: 'NovaSenha123',
        confirmacao: 'NovaSenha123',
      })
      await user.click(salvar())

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          'Perfil atualizado com sucesso.'
        )
      )
      expect(bodies[0]).toEqual({
        senha_atual: 'senha1234',
        nova_senha: 'NovaSenha123',
        confirmacao_nova_senha: 'NovaSenha123',
      })
      expect(screen.getByLabelText('Senha atual')).toHaveValue('')
      expect(screen.getByLabelText('Nova senha')).toHaveValue('')
      expect(screen.getByLabelText('Confirmar nova senha')).toHaveValue('')
    })

    it('shows a 422 wrong current password under "Senha atual" without clearing the session', async () => {
      const user = userEvent.setup()
      renderForm()

      await fill_senha(user, {
        atual: 'senha-errada',
        nova: 'NovaSenha123',
        confirmacao: 'NovaSenha123',
      })
      await user.click(salvar())

      expect(
        await screen.findByText('Senha atual incorreta.')
      ).toBeInTheDocument()
      expect(clearSession).not.toHaveBeenCalled()
      expect(screen.getByLabelText('Nova senha')).toHaveValue('NovaSenha123')
    })

    it('disables the password block with a notice during a support session', () => {
      renderForm({ suporte: { administrador_nome: 'Admin Plataforma' } })

      expect(screen.getByLabelText('Senha atual')).toBeDisabled()
      expect(
        screen.getByText(
          'A senha não pode ser alterada durante uma sessão de suporte.'
        )
      ).toBeInTheDocument()
    })

    it('still lets the photo be saved during a support session', async () => {
      const bodies = capture_put()
      const user = userEvent.setup()
      renderForm({ suporte: { administrador_nome: 'Admin Plataforma' } })

      await user.upload(file_input(), png())
      await waitFor(() => expect(salvar()).toBeEnabled())
      await user.click(salvar())

      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(Object.keys(bodies[0])).toEqual(['avatar'])
    })
  })
})
