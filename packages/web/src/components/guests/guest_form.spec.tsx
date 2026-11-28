import type { Guest } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CEP_FOUND,
  CEP_UNAVAILABLE,
  cep_lookup_requests,
} from '@/mocks/ceps/ceps_handlers'
import { GuestForm } from './guest_form'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const maria: Guest = {
  id: 'guest-1',
  nome_completo: 'Maria Silva',
  tipo_documento: 'cpf',
  numero_documento: '52998224725',
  data_nascimento: '1990-05-20',
  nacionalidade: 'Brasileira',
  sexo: 'Feminino',
  profissao: 'Engenheira',
  telefone: '11999990001',
  email: 'maria@example.com',
  endereco: {
    logradouro: 'Rua das Flores',
    numero_endereco: '10',
    complemento: null,
    bairro: 'Centro',
    cidade: 'São Paulo',
    estado: 'SP',
    cep: '01001-000',
    pais_residencia: 'Brasil',
    estrangeiro: false,
    cmun: '3550308',
  },
  created_at: '2026-11-01T12:00:00.000Z',
  updated_at: '2026-11-01T12:00:00.000Z',
}

const maria_address = maria.endereco as NonNullable<Guest['endereco']>

function renderForm(props: Partial<Parameters<typeof GuestForm>[0]> = {}) {
  const onSubmit = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <GuestForm title="Novo hóspede" onSubmit={onSubmit} {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { onSubmit, user: userEvent.setup() }
}

function save_button() {
  return screen.getByRole('button', { name: /salvar|salvando/i })
}

async function choose_document_type(
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp
) {
  await user.click(screen.getByRole('combobox', { name: /tipo de documento/i }))
  await user.click(await screen.findByRole('option', { name: label }))
}

describe('GuestForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('submits a guest with only the full name', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await user.click(save_button())

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      nome_completo: 'Maria Silva',
    })
  })

  it('submits the document pair and the address fields', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await choose_document_type(user, /^cpf$/i)
    await user.type(
      screen.getByLabelText(/número do documento/i),
      '529.982.247-25'
    )
    await user.type(screen.getByLabelText(/^cidade/i), 'São Paulo')
    await user.type(screen.getByLabelText(/^uf/i), 'SP')
    await user.click(save_button())

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    const input = onSubmit.mock.calls[0][0]
    expect(input.tipo_documento).toBe('cpf')
    expect(input.numero_documento?.replace(/\D/g, '')).toBe('52998224725')
    expect(input.endereco).toMatchObject({ cidade: 'São Paulo', estado: 'SP' })
  })

  it('requires the full name', async () => {
    const { onSubmit, user } = renderForm()

    await user.click(save_button())

    expect(
      await screen.findByText(/nome completo é obrigatório/i)
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('requires the document type when a document number is typed', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await user.type(screen.getByLabelText(/número do documento/i), '123456')
    await user.click(save_button())

    expect(
      await screen.findByText(/tipo e o número do documento/i)
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a CPF with an invalid check digit', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await choose_document_type(user, /^cpf$/i)
    await user.type(
      screen.getByLabelText(/número do documento/i),
      '52998224726'
    )
    await user.click(save_button())

    expect(await screen.findByText(/cpf inválido/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await user.type(screen.getByLabelText(/^e-mail/i), 'maria@')
    await user.click(save_button())

    expect(await screen.findByText(/e-mail inválido/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a state (UF) without exactly 2 letters', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
    await user.type(screen.getByLabelText(/^uf/i), 'S')
    await user.click(save_button())

    expect(await screen.findByText(/uf.*2 letras/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('prefills the fields from the guest being edited', () => {
    renderForm({ title: 'Editar hóspede', defaultValues: maria })

    expect(screen.getByLabelText(/^nome completo/i)).toHaveValue('Maria Silva')
    expect(screen.getByLabelText(/número do documento/i)).toHaveValue(
      '52998224725'
    )
    expect(screen.getByLabelText(/^e-mail/i)).toHaveValue('maria@example.com')
    expect(screen.getByLabelText(/^cidade/i)).toHaveValue('São Paulo')
    expect(
      within(
        screen.getByRole('combobox', { name: /tipo de documento/i })
      ).getByText(/^cpf$/i)
    ).toBeInTheDocument()
  })

  it('disables saving while the submission is pending', () => {
    renderForm({ isPending: true })

    expect(save_button()).toBeDisabled()
  })

  describe('telefone mask (CA17, CA18)', () => {
    it.each([
      ['37999990000', '(37) 99999-0000'],
      ['3732221111', '(37) 3222-1111'],
      ['379999900001234', '(37) 99999-0000'],
      ['ab37c9999d90000', '(37) 99999-0000'],
    ])('typing %s shows %s', async (typed, shown) => {
      const { user } = renderForm()

      await user.type(screen.getByLabelText(/^telefone/i), typed)

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue(shown)
    })

    it('keeps an international phone as typed and sends + and digits', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'John Smith')
      await user.type(screen.getByLabelText(/^telefone/i), '+1 415 555 0100')

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue('+1 415 555 0100')
      await user.click(save_button())
      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].telefone).toBe('+14155550100')
    })
  })

  describe('CEP mask by the "Estrangeiro" flag (RF02, RF03)', () => {
    it('masks the CEP while "Estrangeiro" is unchecked', async () => {
      const { user } = renderForm()

      await user.type(screen.getByLabelText(/^cep/i), '355000001')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('keeps masking when the country is foreign but "Estrangeiro" is unchecked', async () => {
      const { user } = renderForm()
      const country = screen.getByLabelText(/^país/i)

      await user.clear(country)
      await user.type(country, 'Portugal')
      await user.type(screen.getByLabelText(/^cep/i), '35500000')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('keeps a foreign postal code exactly as typed and sends estrangeiro true and cmun null (CA03)', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'John Smith')
      await user.click(screen.getByRole('checkbox', { name: 'Estrangeiro' }))
      await user.type(screen.getByLabelText(/^cep/i), 'SW1A 1AA')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('SW1A 1AA')
      await user.click(save_button())
      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: 'SW1A 1AA',
        estrangeiro: true,
        cmun: null,
      })
      expect(cep_lookup_requests).toHaveLength(0)
    })

    it('rejects a foreign postal code longer than 10 characters', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'John Smith')
      await user.click(screen.getByRole('checkbox', { name: 'Estrangeiro' }))
      await user.type(screen.getByLabelText(/^cep/i), 'SW1A 1AA 12')
      await user.click(save_button())

      // either the input stops at 10 characters or the schema rejects it
      await waitFor(() => {
        const value = (screen.getByLabelText(/^cep/i) as HTMLInputElement).value
        const rejected = screen.queryByText(
          'Código postal deve ter no máximo 10 caracteres.'
        )
        expect(value.length <= 10 || rejected !== null).toBe(true)
      })
      if (onSubmit.mock.calls.length > 0) {
        expect(
          onSubmit.mock.calls[0][0].endereco.cep.length
        ).toBeLessThanOrEqual(10)
      }
    })
  })

  describe('CEP lookup', () => {
    async function fill_found_cep(user: ReturnType<typeof userEvent.setup>) {
      await user.type(screen.getByLabelText(/^cep/i), CEP_FOUND)
      await waitFor(() =>
        expect(screen.getByLabelText(/^logradouro/i)).toHaveValue(
          'Avenida Paulista'
        )
      )
    }

    it('puts CEP and "Estrangeiro" first in the address section (CA02)', () => {
      renderForm()

      const heading = screen.getByRole('heading', { name: /^endereço$/i })
      const cep = screen.getByLabelText(/^cep/i)
      const estrangeiro = screen.getByRole('checkbox', { name: 'Estrangeiro' })
      const follows = (a: Node, b: Node) =>
        Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

      expect(follows(heading, cep)).toBe(true)
      expect(follows(cep, estrangeiro)).toBe(true)
      for (const label of [
        /^logradouro/i,
        /^número$/i,
        /^complemento/i,
        /^bairro/i,
        /^cidade/i,
        /^uf/i,
        /^país/i,
      ]) {
        expect(follows(estrangeiro, screen.getByLabelText(label))).toBe(true)
      }
    })

    it('fills street, neighborhood, city, UF and country and sends cmun (CA01)', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await fill_found_cep(user)

      expect(screen.getByLabelText(/^bairro/i)).toHaveValue('Bela Vista')
      expect(screen.getByLabelText(/^cidade/i)).toHaveValue('São Paulo')
      expect(screen.getByLabelText(/^uf/i)).toHaveValue('SP')
      expect(screen.getByLabelText(/^país/i)).toHaveValue('Brasil')
      await user.click(save_button())
      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
        logradouro: 'Avenida Paulista',
        cidade: 'São Paulo',
        estado: 'SP',
      })
    })

    it('overwrites the previous street but keeps número and complemento (RF07)', async () => {
      const { user } = renderForm({
        title: 'Editar hóspede',
        defaultValues: {
          ...maria,
          endereco: {
            ...maria_address,
            cep: null,
            numero_endereco: '1578',
            complemento: 'Apto 91',
            cmun: null,
          },
        },
      })

      await fill_found_cep(user)

      expect(screen.getByLabelText(/^bairro/i)).toHaveValue('Bela Vista')
      expect(screen.getByLabelText(/^número$/i)).toHaveValue('1578')
      expect(screen.getByLabelText(/^complemento/i)).toHaveValue('Apto 91')
    })

    it.each([
      [/^cidade/i, 'Campinas'],
      [/^uf/i, 'RJ'],
    ])('sends cmun null after %s is edited post-lookup (CA14)', async (label, value) => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await fill_found_cep(user)
      const field = screen.getByLabelText(label)
      await user.clear(field)
      await user.type(field, value)
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco.cmun).toBeNull()
    })

    it('sends cmun null after the CEP is changed post-lookup (RF08)', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await fill_found_cep(user)
      await user.type(screen.getByLabelText(/^cep/i), '{backspace}')
      await user.click(screen.getByLabelText(/^bairro/i))
      await user.type(screen.getByLabelText(/^cep/i), '1')
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: '01310931',
        cmun: null,
      })
    })

    it('sends cmun null after "Estrangeiro" is checked post-lookup (RF08)', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await fill_found_cep(user)
      await user.click(screen.getByRole('checkbox', { name: 'Estrangeiro' }))
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        estrangeiro: true,
        cmun: null,
      })
    })

    it('shows the unavailable toast and still saves the typed address (CA08)', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await user.type(screen.getByLabelText(/^cep/i), CEP_UNAVAILABLE)
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          'Serviço de consulta de endereços indisponível no momento'
        )
      )
      await user.type(screen.getByLabelText(/^logradouro/i), 'Rua Manual')
      await user.type(screen.getByLabelText(/^cidade/i), 'Oliveira')
      await user.type(screen.getByLabelText(/^uf/i), 'MG')
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: CEP_UNAVAILABLE,
        logradouro: 'Rua Manual',
        cidade: 'Oliveira',
        estado: 'MG',
        estrangeiro: false,
        cmun: null,
      })
    })

    it('opens a saved address without looking up and keeps its cmun (CA12)', async () => {
      const { onSubmit, user } = renderForm({
        title: 'Editar hóspede',
        defaultValues: maria,
      })

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('01001-000')
      expect(
        screen.getByRole('checkbox', { name: 'Estrangeiro' })
      ).not.toBeChecked()
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: '01001000',
        estrangeiro: false,
        cmun: '3550308',
      })
      expect(cep_lookup_requests).toHaveLength(0)
    })

    it('opens a foreign address with "Estrangeiro" checked (CA12)', () => {
      renderForm({
        title: 'Editar hóspede',
        defaultValues: {
          ...maria,
          endereco: {
            ...maria_address,
            cep: 'SW1A 1AA',
            pais_residencia: 'Reino Unido',
            estrangeiro: true,
            cmun: null,
          },
        },
      })

      expect(
        screen.getByRole('checkbox', { name: 'Estrangeiro' })
      ).toBeChecked()
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('SW1A 1AA')
      expect(cep_lookup_requests).toHaveLength(0)
    })
  })

  describe('payload (CA20)', () => {
    it('sends the Brazilian phone and CEP with digits only', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await user.type(screen.getByLabelText(/^telefone/i), '37999990000')
      await user.type(screen.getByLabelText(/^cep/i), '35500000')
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      const input = onSubmit.mock.calls[0][0]
      expect(input.telefone).toBe('37999990000')
      expect(input.endereco?.cep).toBe('35500000')
    })

    it('sends empty phone and email as null', async () => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await user.click(save_button())

      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      const input = onSubmit.mock.calls[0][0]
      expect(input.telefone).toBeNull()
      expect(input.email).toBeNull()
    })
  })

  describe('phone and CEP validation (CA21)', () => {
    it.each([
      [/^telefone/i, '379999999', 'Telefone deve ter 10 ou 11 dígitos.'],
      [/^telefone/i, '+1234567', 'Telefone internacional inválido.'],
      [/^telefone/i, '+1234567890123456', 'Telefone internacional inválido.'],
      [/^cep/i, '3550000', 'CEP deve ter 8 dígitos.'],
    ])('field %s with %s shows "%s" and does not submit', async (label, typed, message) => {
      const { onSubmit, user } = renderForm()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Maria Silva')
      await user.type(screen.getByLabelText(label), typed)
      await user.click(save_button())

      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe('editing formatted values (CA22)', () => {
    it('shows the saved phone and CEP formatted', () => {
      renderForm({
        title: 'Editar hóspede',
        defaultValues: {
          ...maria,
          telefone: '37999990000',
          endereco: {
            ...maria_address,
            cep: '35500000',
            pais_residencia: 'Brasil',
          },
        },
      })

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue('(37) 99999-0000')
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('shows legacy formatted values formatted', () => {
      renderForm({
        title: 'Editar hóspede',
        defaultValues: {
          ...maria,
          telefone: '37 3222-1111',
          endereco: {
            ...maria_address,
            cep: '35.500-000',
            pais_residencia: null,
          },
        },
      })

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue('(37) 3222-1111')
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('shows international phone and foreign postal code as saved', () => {
      renderForm({
        title: 'Editar hóspede',
        defaultValues: {
          ...maria,
          telefone: '+14155550100',
          endereco: {
            ...maria_address,
            cep: '1000-001',
            pais_residencia: 'Portugal',
            estrangeiro: true,
            cmun: null,
          },
        },
      })

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue('+14155550100')
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('1000-001')
    })
  })
})
