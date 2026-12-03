import type { CnpjLookupResult } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CNPJ_FOUND,
  CNPJ_INVALID,
  CNPJ_NOT_FOUND,
  CNPJ_PARTIAL,
  CNPJ_UNAVAILABLE,
  cnpj_found_fixture,
  cnpj_lookup_requests,
  reset_cnpj_lookup_requests,
} from '@/mocks/cnpjs/cnpjs_handlers'
import { server } from '@/mocks/server'
import { CnpjField } from './cnpj_field'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const UNAVAILABLE_TOAST = 'Serviço de consulta de CNPJ indisponível no momento'
const NOT_FOUND_TOAST = 'CNPJ não encontrado. Preencha os dados manualmente.'
const INVALID_TOAST = 'CNPJ inválido.'

interface HarnessProps {
  initialValue?: string
  disabled?: boolean
  invalid?: boolean
  onCompanyFound?: (result: CnpjLookupResult) => void
}

/** Controlled host, the way the forms use CnpjField (value in digits). */
function Harness({
  initialValue = '',
  disabled,
  invalid,
  onCompanyFound = vi.fn(),
}: HarnessProps) {
  const [value, setValue] = useState(initialValue)
  return (
    <>
      <label htmlFor="cnpj">CNPJ</label>
      <CnpjField
        id="cnpj"
        value={value}
        onChange={setValue}
        onCompanyFound={onCompanyFound}
        disabled={disabled}
        aria-invalid={invalid}
      />
      <output aria-label="valor do formulário">{value}</output>
    </>
  )
}

function setup(props: HarnessProps = {}) {
  const onCompanyFound = props.onCompanyFound ?? vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness {...props} onCompanyFound={onCompanyFound} />
    </QueryClientProvider>
  )
  return {
    user: userEvent.setup(),
    onCompanyFound,
    cnpj_input: () => screen.getByLabelText('CNPJ'),
    form_value: () => screen.getByLabelText('valor do formulário'),
  }
}

describe('CnpjField', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reset_cnpj_lookup_requests()
  })

  it('masks the CNPJ while typing and keeps the form value in digits (RF06)', async () => {
    const { user, cnpj_input, form_value } = setup()

    await user.type(cnpj_input(), '191312430001')

    expect(cnpj_input()).toHaveValue('19.131.243/0001')
    expect(form_value()).toHaveTextContent(/^191312430001$/)
  })

  it('does not look up before the 14th digit', async () => {
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), '1913124300019')

    expect(cnpj_lookup_requests).toHaveLength(0)
    expect(onCompanyFound).not.toHaveBeenCalled()
  })

  it('looks up on the 14th digit and reports the company found (RF06)', async () => {
    const { user, cnpj_input, form_value, onCompanyFound } = setup()

    await user.type(cnpj_input(), CNPJ_FOUND)

    await waitFor(() =>
      expect(onCompanyFound).toHaveBeenCalledWith(cnpj_found_fixture)
    )
    expect(onCompanyFound).toHaveBeenCalledTimes(1)
    expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
    expect(cnpj_input()).toHaveValue('19.131.243/0001-97')
    expect(form_value()).toHaveTextContent(/^19131243000197$/)
  })

  it('does not look up when the form opens with a saved CNPJ (RF06)', () => {
    const { cnpj_input } = setup({ initialValue: CNPJ_FOUND })

    expect(cnpj_input()).toHaveValue('19.131.243/0001-97')
    expect(cnpj_lookup_requests).toHaveLength(0)
  })

  it.each([
    ['404', CNPJ_NOT_FOUND, 'warning', NOT_FOUND_TOAST],
    ['400', CNPJ_INVALID, 'warning', INVALID_TOAST],
    ['503', CNPJ_UNAVAILABLE, 'error', UNAVAILABLE_TOAST],
  ] as const)('on %s shows its toast, reports nothing and keeps the field editable (CA12)', async (_status, cnpj, kind, message) => {
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), cnpj)

    await waitFor(() => expect(toast[kind]).toHaveBeenCalledWith(message))
    expect(onCompanyFound).not.toHaveBeenCalled()
    expect(cnpj_input()).toBeEnabled()
    await user.clear(cnpj_input())
    await user.type(cnpj_input(), '12')
    expect(cnpj_input()).toHaveValue('12')
  })

  it('reports a partial company as returned (nulls are handled by the form)', async () => {
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), CNPJ_PARTIAL)

    await waitFor(() =>
      expect(onCompanyFound).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: CNPJ_PARTIAL, nome_fantasia: null })
      )
    )
  })

  it('does not request the same CNPJ again after retyping it (RNF04)', async () => {
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), CNPJ_FOUND)
    await waitFor(() => expect(onCompanyFound).toHaveBeenCalledTimes(1))
    await user.clear(cnpj_input())
    await user.type(cnpj_input(), CNPJ_FOUND)

    await waitFor(() => expect(onCompanyFound).toHaveBeenCalledTimes(2))
    expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
  })

  it('requests a failed CNPJ again when it is retyped (RNF04)', async () => {
    const { user, cnpj_input } = setup()

    await user.type(cnpj_input(), CNPJ_UNAVAILABLE)
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1))
    await user.clear(cnpj_input())
    await user.type(cnpj_input(), CNPJ_UNAVAILABLE)

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(2))
    expect(cnpj_lookup_requests).toEqual([CNPJ_UNAVAILABLE, CNPJ_UNAVAILABLE])
  })

  it('marks the field busy and keeps it editable while the lookup is pending (RF08)', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get('http://localhost:3000/admin/cnpjs/:cnpj', async () => {
        await gate
        return HttpResponse.json(cnpj_found_fixture)
      })
    )
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), CNPJ_FOUND)

    await waitFor(() =>
      expect(cnpj_input()).toHaveAttribute('aria-busy', 'true')
    )
    expect(cnpj_input()).toBeEnabled()
    release()
    await waitFor(() => expect(onCompanyFound).toHaveBeenCalled())
    expect(cnpj_input()).not.toHaveAttribute('aria-busy', 'true')
  })

  it('discards a stale answer when the CNPJ changes before it arrives (RF09, CA13)', async () => {
    const STALE_CNPJ = '33000167000101'
    const stale_result: CnpjLookupResult = {
      ...cnpj_found_fixture,
      cnpj: STALE_CNPJ,
      razao_social: 'EMPRESA ANTIGA SA',
    }
    let release_stale: () => void = () => {}
    const stale_gate = new Promise<void>(resolve => {
      release_stale = resolve
    })
    let stale_answered = false
    server.use(
      http.get(`http://localhost:3000/admin/cnpjs/${STALE_CNPJ}`, async () => {
        await stale_gate
        stale_answered = true
        return HttpResponse.json(stale_result)
      })
    )
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), STALE_CNPJ)
    await user.clear(cnpj_input())
    await user.type(cnpj_input(), CNPJ_FOUND)
    await waitFor(() =>
      expect(onCompanyFound).toHaveBeenCalledWith(cnpj_found_fixture)
    )

    release_stale()
    await waitFor(() => expect(stale_answered).toBe(true))
    // let the stale Axios response settle through React Query before asserting
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    expect(onCompanyFound).not.toHaveBeenCalledWith(stale_result)
    expect(onCompanyFound).toHaveBeenCalledTimes(1)
  })

  it('discards the answer when the user erases a digit before it arrives (RF09)', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    let answered = false
    server.use(
      http.get('http://localhost:3000/admin/cnpjs/:cnpj', async () => {
        await gate
        answered = true
        return HttpResponse.json(cnpj_found_fixture)
      })
    )
    const { user, cnpj_input, onCompanyFound } = setup()

    await user.type(cnpj_input(), CNPJ_FOUND)
    await user.type(cnpj_input(), '{Backspace}')
    release()
    await waitFor(() => expect(answered).toBe(true))
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    expect(onCompanyFound).not.toHaveBeenCalled()
  })

  it('disables the input when disabled', () => {
    const { cnpj_input } = setup({ disabled: true })

    expect(cnpj_input()).toBeDisabled()
  })

  it('forwards aria-invalid to the input', () => {
    const { cnpj_input } = setup({ invalid: true })

    expect(cnpj_input()).toHaveAttribute('aria-invalid', 'true')
  })
})
