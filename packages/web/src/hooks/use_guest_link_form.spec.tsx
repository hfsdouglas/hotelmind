import type { Guest } from '@hotelmind/contracts'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { useForm } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  guest_lookup_requests,
  LOOKUP_AMBIGUOUS_PHONE,
  LOOKUP_ERROR_PHONE,
  LOOKUP_OTHER_HOTEL_PHONE,
  LOOKUP_OTHER_SINGLE_PHONE,
  LOOKUP_SINGLE_EMAIL,
  LOOKUP_SINGLE_PHONE,
} from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { useGuestLinkForm } from './use_guest_link_form'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const AMBIGUOUS_TOAST =
  'Mais de um hóspede com este contato. Use a busca para escolher.'
const LOOKUP_URL = 'http://localhost:3000/guests/lookup'

const joao: Guest = {
  id: 'guest-2',
  nome_completo: 'João Souza',
  tipo_documento: 'passaporte',
  numero_documento: 'AB123456',
  data_nascimento: null,
  nacionalidade: null,
  sexo: null,
  profissao: null,
  telefone: '21988887777',
  email: 'joao@example.com',
  endereco: null,
  created_at: '2026-11-01T12:00:00.000Z',
  updated_at: '2026-11-01T12:00:00.000Z',
}

interface FormValues {
  nome: string
  telefone: string
  email: string
}

/**
 * Minimal form wired like the real ones: the hook's handlers are chained into
 * the phone/e-mail inputs; link state is rendered as text.
 */
function Harness({
  initial_guest,
}: {
  initial_guest?: { id: string; nome_completo: string } | null
}) {
  const form = useForm<FormValues>({
    defaultValues: { nome: '', telefone: '', email: '' },
  })
  const link = useGuestLinkForm({
    setValue: form.setValue,
    fields: { nome: 'nome', telefone: 'telefone', email: 'email' },
    initial_guest,
  })
  const phone = form.register('telefone')
  const email = form.register('email')

  return (
    <form>
      <label>
        Nome Completo
        <input {...form.register('nome')} />
      </label>
      <label>
        Celular
        <input
          {...phone}
          onChange={event => {
            void phone.onChange(event)
            link.phone_handlers.onChange(event)
          }}
          onBlur={event => {
            void phone.onBlur(event)
            link.phone_handlers.onBlur(event)
          }}
        />
      </label>
      {link.is_phone_loading && (
        <span role="status" aria-label="Buscando hóspede (celular)" />
      )}
      <label>
        E-mail
        <input
          {...email}
          onChange={event => {
            void email.onChange(event)
            link.email_handlers.onChange(event)
          }}
          onBlur={event => {
            void email.onBlur(event)
            link.email_handlers.onBlur?.(event)
          }}
        />
      </label>
      {link.is_email_loading && (
        <span role="status" aria-label="Buscando hóspede (e-mail)" />
      )}
      <p>vinculado: {link.linked_guest?.nome_completo ?? 'nenhum'}</p>
      <p>hospede_id: {link.hospede_id ?? 'null'}</p>
      <button type="button" onClick={() => link.select_guest(joao)}>
        Selecionar João
      </button>
      <button type="button" onClick={() => link.unlink()}>
        Desvincular
      </button>
    </form>
  )
}

function render_harness(
  initial_guest?: { id: string; nome_completo: string } | null
) {
  const user = userEvent.setup()
  render_with_providers(<Harness initial_guest={initial_guest} />)
  return { user }
}

const nome = () => screen.getByLabelText('Nome Completo')
const celular = () => screen.getByLabelText('Celular')
const email = () => screen.getByLabelText('E-mail')

describe('useGuestLinkForm', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('select_guest and unlink (RF04)', () => {
    it('fills name, masked phone and e-mail and links the guest', async () => {
      const { user } = render_harness()

      await user.click(screen.getByRole('button', { name: 'Selecionar João' }))

      expect(nome()).toHaveValue('João Souza')
      expect(celular()).toHaveValue('(21) 98888-7777')
      expect(email()).toHaveValue('joao@example.com')
      expect(screen.getByText('vinculado: João Souza')).toBeInTheDocument()
      expect(screen.getByText('hospede_id: guest-2')).toBeInTheDocument()
    })

    it('overwrites values already typed', async () => {
      const { user } = render_harness()
      await user.type(nome(), 'Outro nome')

      await user.click(screen.getByRole('button', { name: 'Selecionar João' }))

      expect(nome()).toHaveValue('João Souza')
    })

    it('does not trigger a background lookup when fields are filled by code (RF08)', async () => {
      const { user } = render_harness()

      await user.click(screen.getByRole('button', { name: 'Selecionar João' }))

      expect(guest_lookup_requests).toHaveLength(0)
    })

    it('unlink clears only hospede_id and keeps the fields', async () => {
      const { user } = render_harness()
      await user.click(screen.getByRole('button', { name: 'Selecionar João' }))

      await user.click(screen.getByRole('button', { name: 'Desvincular' }))

      expect(screen.getByText('hospede_id: null')).toBeInTheDocument()
      expect(screen.getByText('vinculado: nenhum')).toBeInTheDocument()
      expect(nome()).toHaveValue('João Souza')
      expect(email()).toHaveValue('joao@example.com')
    })

    it('keeps the link when the user edits the name manually', async () => {
      const { user } = render_harness()
      await user.click(screen.getByRole('button', { name: 'Selecionar João' }))

      await user.clear(nome())
      await user.type(nome(), 'João S.')

      expect(screen.getByText('hospede_id: guest-2')).toBeInTheDocument()
    })
  })

  describe('initial_guest (CA06)', () => {
    it('starts linked to the initial guest without any lookup', async () => {
      render_harness({ id: 'guest-1', nome_completo: 'Maria Silva' })

      expect(screen.getByText('vinculado: Maria Silva')).toBeInTheDocument()
      expect(screen.getByText('hospede_id: guest-1')).toBeInTheDocument()
      expect(guest_lookup_requests).toHaveLength(0)
    })

    it('starts unlinked without initial_guest', () => {
      render_harness(null)

      expect(screen.getByText('hospede_id: null')).toBeInTheDocument()
    })
  })

  describe('phone lookup triggers (RF05)', () => {
    it('does not look up while the phone has fewer than 11 digits', async () => {
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_SINGLE_PHONE.slice(0, 10))

      expect(guest_lookup_requests).toHaveLength(0)
    })

    it('looks up by the digits when the 11th digit is typed and fills the form (CA04)', async () => {
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_SINGLE_PHONE)

      expect(
        await screen.findByText('vinculado: Maria Silva')
      ).toBeInTheDocument()
      expect(guest_lookup_requests).toHaveLength(1)
      expect(guest_lookup_requests[0].get('telefone')).toBe(LOOKUP_SINGLE_PHONE)
      expect(nome()).toHaveValue('Maria Silva')
      expect(email()).toHaveValue('maria@example.com')
      expect(screen.getByText('hospede_id: guest-1')).toBeInTheDocument()
    })

    it('looks up a masked phone by its digits', async () => {
      const { user } = render_harness()

      await user.type(celular(), '(11) 99999-0001')

      await screen.findByText('vinculado: Maria Silva')
      expect(guest_lookup_requests[0].get('telefone')).toBe(LOOKUP_SINGLE_PHONE)
    })

    it('sends the 10-digit phone to the API on blur', async () => {
      let telefone: string | null = null
      server.use(
        http.get(LOOKUP_URL, ({ request }) => {
          telefone = new URL(request.url).searchParams.get('telefone')
          return HttpResponse.json({ guest: null, ambiguous: false })
        })
      )
      const { user } = render_harness()
      await user.type(celular(), '1133334444')

      await user.tab()

      await waitFor(() => expect(telefone).toBe('1133334444'))
    })

    it('does not look up on blur with fewer than 10 digits', async () => {
      const { user } = render_harness()
      await user.type(celular(), '113333444')

      await user.tab()

      expect(guest_lookup_requests).toHaveLength(0)
    })

    it('shows the phone spinner while the lookup is pending', async () => {
      let release: () => void = () => {}
      const gate = new Promise<void>(resolve => {
        release = resolve
      })
      server.use(
        http.get(LOOKUP_URL, async () => {
          await gate
          return HttpResponse.json({ guest: null, ambiguous: false })
        })
      )
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_SINGLE_PHONE)

      expect(
        await screen.findByRole('status', {
          name: 'Buscando hóspede (celular)',
        })
      ).toBeInTheDocument()
      release()
      await waitFor(() =>
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
      )
    })
  })

  describe('e-mail lookup trigger (RF05)', () => {
    afterEach(() => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    })

    /**
     * Fully deterministic fake clock (no `shouldAdvanceTime`, which lets real
     * time leak into the 500 ms window). RTL only drives fake timers when it
     * sees a `jest` global, so expose Vitest's clock through one; otherwise its
     * async wrapper waits on a faked `setTimeout(0)` forever.
     */
    function fake_timer_user() {
      vi.useFakeTimers()
      vi.stubGlobal('jest', {
        advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms),
      })
      render_with_providers(<Harness />)
      return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    }

    it('looks up a valid e-mail 500 ms after the last keystroke (CA04)', async () => {
      const user = fake_timer_user()

      await user.type(email(), LOOKUP_SINGLE_EMAIL)
      await act(() => vi.advanceTimersByTimeAsync(499))
      expect(guest_lookup_requests).toHaveLength(0)

      await act(() => vi.advanceTimersByTimeAsync(1))

      expect(
        await screen.findByText('vinculado: Maria Silva')
      ).toBeInTheDocument()
      expect(guest_lookup_requests).toHaveLength(1)
      expect(guest_lookup_requests[0].get('email')).toBe(LOOKUP_SINGLE_EMAIL)
      expect(nome()).toHaveValue('Maria Silva')
      expect(celular()).toHaveValue('(11) 99999-0001')
    })

    it('does not look up an invalid e-mail', async () => {
      const user = fake_timer_user()

      await user.type(email(), 'maria@exa')
      await act(() => vi.advanceTimersByTimeAsync(600))

      expect(guest_lookup_requests).toHaveLength(0)
    })
  })

  describe('lookup results (RF07, CA05)', () => {
    it('does nothing when the match is the guest already linked', async () => {
      const { user } = render_harness({
        id: 'guest-1',
        nome_completo: 'Maria Silva',
      })
      await user.type(nome(), 'Maria S.')

      await user.type(celular(), LOOKUP_SINGLE_PHONE)

      await waitFor(() => expect(guest_lookup_requests).toHaveLength(1))
      await waitFor(() =>
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
      )
      expect(nome()).toHaveValue('Maria S.')
      expect(email()).toHaveValue('')
      expect(screen.getByText('hospede_id: guest-1')).toBeInTheDocument()
    })

    it('replaces the link when the match is another guest', async () => {
      const { user } = render_harness({
        id: 'guest-1',
        nome_completo: 'Maria Silva',
      })

      await user.type(celular(), LOOKUP_OTHER_SINGLE_PHONE)

      expect(
        await screen.findByText('vinculado: João Souza')
      ).toBeInTheDocument()
      expect(nome()).toHaveValue('João Souza')
      expect(screen.getByText('hospede_id: guest-2')).toBeInTheDocument()
    })

    it('stays silent and keeps the current link when nothing matches', async () => {
      const { user } = render_harness({
        id: 'guest-1',
        nome_completo: 'Maria Silva',
      })
      await user.type(nome(), 'Digitado')

      await user.type(celular(), '11911112222')

      await waitFor(() => expect(guest_lookup_requests).toHaveLength(1))
      await waitFor(() =>
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
      )
      expect(nome()).toHaveValue('Digitado')
      expect(screen.getByText('hospede_id: guest-1')).toBeInTheDocument()
      expect(toast.info).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
    })

    it('never links a guest of another hotel with the same phone (tenancy)', async () => {
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_OTHER_HOTEL_PHONE)

      await waitFor(() => expect(guest_lookup_requests).toHaveLength(1))
      await waitFor(() =>
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
      )
      expect(nome()).toHaveValue('')
      expect(screen.getByText('hospede_id: null')).toBeInTheDocument()
    })

    it('shows the info toast and fills nothing for an ambiguous contact', async () => {
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_AMBIGUOUS_PHONE)

      await waitFor(() =>
        expect(toast.info).toHaveBeenCalledWith(AMBIGUOUS_TOAST)
      )
      expect(nome()).toHaveValue('')
      expect(screen.getByText('hospede_id: null')).toBeInTheDocument()
    })

    it('stays silent on 5xx and keeps the form editable', async () => {
      const { user } = render_harness()

      await user.type(celular(), LOOKUP_ERROR_PHONE)

      await waitFor(() => expect(guest_lookup_requests).toHaveLength(1))
      await waitFor(() =>
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
      )
      expect(toast.error).not.toHaveBeenCalled()
      expect(toast.info).not.toHaveBeenCalled()
      await user.type(nome(), 'Ainda editável')
      expect(nome()).toHaveValue('Ainda editável')
    })
  })
})
