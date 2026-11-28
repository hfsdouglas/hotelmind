import type { CepLookupResult } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lookup_cep } from '@/api/ceps.service'
import {
  CEP_FOUND,
  CEP_NOT_FOUND,
  CEP_SYSTEM_FALLBACK,
  CEP_UNAVAILABLE,
  cep_found_fixture,
  cep_lookup_requests,
  cep_system_fixture,
} from '@/mocks/ceps/ceps_handlers'
import { server } from '@/mocks/server'
import { CepField } from './cep_field'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const UNAVAILABLE_TOAST =
  'Serviço de consulta de endereços indisponível no momento'
const NOT_FOUND_TOAST = 'CEP não encontrado. Preencha o endereço manualmente.'

interface HarnessProps {
  initialCep?: string
  initialEstrangeiro?: boolean
  disabled?: boolean
  error?: string
  onAddressFound?: (result: CepLookupResult) => void
  onEstrangeiroChange?: (value: boolean) => void
}

/** Controlled host, the way the forms use CepField. */
function Harness({
  initialCep = '',
  initialEstrangeiro = false,
  disabled,
  error,
  onAddressFound = vi.fn(),
  onEstrangeiroChange = vi.fn(),
}: HarnessProps) {
  const [cep, setCep] = useState(initialCep)
  const [estrangeiro, setEstrangeiro] = useState(initialEstrangeiro)
  return (
    <CepField
      id="cep"
      cep={cep}
      estrangeiro={estrangeiro}
      onCepChange={setCep}
      onEstrangeiroChange={value => {
        setEstrangeiro(value)
        onEstrangeiroChange(value)
      }}
      onAddressFound={onAddressFound}
      fetcher={lookup_cep}
      disabled={disabled}
      error={error}
    />
  )
}

function setup(props: HarnessProps = {}) {
  const onAddressFound = props.onAddressFound ?? vi.fn()
  const onEstrangeiroChange = props.onEstrangeiroChange ?? vi.fn()
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <Harness
        {...props}
        onAddressFound={onAddressFound}
        onEstrangeiroChange={onEstrangeiroChange}
      />
    </QueryClientProvider>
  )
  return {
    user: userEvent.setup(),
    onAddressFound,
    onEstrangeiroChange,
    cep_input: () => screen.getByRole('textbox', { name: /^CEP/ }),
    estrangeiro_checkbox: () =>
      screen.getByRole('checkbox', { name: 'Estrangeiro' }),
  }
}

describe('CepField', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the CEP input followed by the "Estrangeiro" checkbox (RF01)', () => {
    const { cep_input, estrangeiro_checkbox } = setup()

    const input = cep_input()
    const checkbox = estrangeiro_checkbox()
    expect(
      input.compareDocumentPosition(checkbox) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(checkbox).not.toBeChecked()
  })

  it('masks the CEP as 00000-000 while typing (RF02)', async () => {
    const { user, cep_input } = setup()

    await user.type(cep_input(), '0131093')

    expect(cep_input()).toHaveValue('01310-93')
  })

  it('looks up on the 8th digit and reports the address found (CA01)', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), CEP_FOUND)

    await waitFor(() =>
      expect(onAddressFound).toHaveBeenCalledWith(cep_found_fixture)
    )
    expect(onAddressFound).toHaveBeenCalledTimes(1)
    expect(cep_lookup_requests).toEqual([CEP_FOUND])
    expect(cep_input()).toHaveValue('01310-930')
  })

  it('fills from a fallback answer (source "system") with no toast; the field ignores source (CA05)', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), CEP_SYSTEM_FALLBACK)

    await waitFor(() =>
      expect(onAddressFound).toHaveBeenCalledWith(cep_system_fixture)
    )
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('does not look up before the 8th digit', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), '0131093')

    expect(cep_lookup_requests).toHaveLength(0)
    expect(onAddressFound).not.toHaveBeenCalled()
  })

  it('keeps free text without mask and never looks up when "Estrangeiro" is checked (CA03)', async () => {
    const { user, cep_input, estrangeiro_checkbox, onEstrangeiroChange } =
      setup()

    await user.click(estrangeiro_checkbox())
    await user.type(cep_input(), 'SW1A 1AA')

    expect(onEstrangeiroChange).toHaveBeenCalledWith(true)
    expect(estrangeiro_checkbox()).toBeChecked()
    expect(cep_input()).toHaveValue('SW1A 1AA')
    expect(cep_lookup_requests).toHaveLength(0)
  })

  it('does not look up 8 digits typed in a foreign postal code', async () => {
    const { user, cep_input, onAddressFound } = setup({
      initialEstrangeiro: true,
    })

    await user.type(cep_input(), CEP_FOUND)

    expect(cep_input()).toHaveValue(CEP_FOUND)
    expect(cep_lookup_requests).toHaveLength(0)
    expect(onAddressFound).not.toHaveBeenCalled()
  })

  it('limits a foreign postal code to 10 characters', async () => {
    const { user, cep_input } = setup({ initialEstrangeiro: true })

    await user.type(cep_input(), 'ABCDEFGHIJKL')

    expect(cep_input()).toHaveValue('ABCDEFGHIJ')
  })

  it('does not look up when the form opens with a saved CEP (RF11)', () => {
    setup({ initialCep: CEP_FOUND })

    expect(screen.getByRole('textbox', { name: /^CEP/ })).toHaveValue(
      '01310-930'
    )
    expect(cep_lookup_requests).toHaveLength(0)
  })

  it('shows the unavailable toast on 503 and keeps the field editable (CA08)', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), CEP_UNAVAILABLE)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
    )
    expect(onAddressFound).not.toHaveBeenCalled()
    expect(cep_input()).toBeEnabled()
    await user.clear(cep_input())
    await user.type(cep_input(), '12345')
    expect(cep_input()).toHaveValue('12345')
  })

  it('shows the unavailable toast on a network error (RF09)', async () => {
    server.use(
      http.get('http://localhost:3000/ceps/:cep', () => HttpResponse.error())
    )
    const { user, cep_input } = setup()

    await user.type(cep_input(), CEP_FOUND)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
    )
  })

  it('shows the not-found warning on 404 (CA09)', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), CEP_NOT_FOUND)

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(NOT_FOUND_TOAST)
    )
    expect(onAddressFound).not.toHaveBeenCalled()
  })

  it('does not request the same CEP again after retyping it (RNF03)', async () => {
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), CEP_FOUND)
    await waitFor(() => expect(onAddressFound).toHaveBeenCalledTimes(1))
    await user.clear(cep_input())
    await user.type(cep_input(), CEP_FOUND)

    await waitFor(() => expect(onAddressFound).toHaveBeenCalledTimes(2))
    expect(cep_lookup_requests).toEqual([CEP_FOUND])
  })

  it('keeps the field editable while the lookup is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get('http://localhost:3000/ceps/:cep', async () => {
        await gate
        return HttpResponse.json(cep_found_fixture)
      })
    )
    const { user, cep_input, estrangeiro_checkbox } = setup()

    await user.type(cep_input(), CEP_FOUND)

    expect(cep_input()).toBeEnabled()
    expect(estrangeiro_checkbox()).toBeEnabled()
    release()
  })

  it('discards a stale answer when the CEP changes before it arrives (RNF03)', async () => {
    const STALE_CEP = '30140071'
    const stale_result: CepLookupResult = {
      cep: STALE_CEP,
      logradouro: 'Rua Antiga',
      bairro: 'Funcionários',
      cidade: 'Belo Horizonte',
      estado: 'MG',
      cmun: '3106200',
      source: 'system',
    }
    let release_stale: () => void = () => {}
    const stale_gate = new Promise<void>(resolve => {
      release_stale = resolve
    })
    let stale_answered = false
    server.use(
      http.get(`http://localhost:3000/ceps/${STALE_CEP}`, async () => {
        await stale_gate
        stale_answered = true
        return HttpResponse.json(stale_result)
      })
    )
    const { user, cep_input, onAddressFound } = setup()

    await user.type(cep_input(), STALE_CEP)
    await user.clear(cep_input())
    await user.type(cep_input(), CEP_FOUND)
    await waitFor(() =>
      expect(onAddressFound).toHaveBeenCalledWith(cep_found_fixture)
    )

    release_stale()
    await waitFor(() => expect(stale_answered).toBe(true))
    // let the stale Axios response settle through React Query before asserting
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    expect(onAddressFound).not.toHaveBeenCalledWith(stale_result)
    expect(onAddressFound).toHaveBeenCalledTimes(1)
  })

  it('disables the CEP input and the checkbox when disabled', () => {
    const { cep_input, estrangeiro_checkbox } = setup({ disabled: true })

    expect(cep_input()).toBeDisabled()
    expect(estrangeiro_checkbox()).toBeDisabled()
  })

  it('shows the validation error message', () => {
    setup({ error: 'CEP deve ter 8 dígitos.' })

    expect(screen.getByText('CEP deve ter 8 dígitos.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /^CEP/ })).toHaveAttribute(
      'aria-invalid',
      'true'
    )
  })
})
