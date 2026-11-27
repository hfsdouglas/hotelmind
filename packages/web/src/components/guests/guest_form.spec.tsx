import type { Guest } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { GuestForm } from './guest_form'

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
  },
  created_at: '2026-11-01T12:00:00.000Z',
  updated_at: '2026-11-01T12:00:00.000Z',
}

const maria_address = maria.endereco as NonNullable<Guest['endereco']>

function renderForm(props: Partial<Parameters<typeof GuestForm>[0]> = {}) {
  const onSubmit = vi.fn()
  render(
    <MemoryRouter>
      <GuestForm title="Novo hóspede" onSubmit={onSubmit} {...props} />
    </MemoryRouter>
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

  describe('CEP mask (CA19, CA23)', () => {
    it('masks the CEP while the country is empty', async () => {
      const { user } = renderForm()

      await user.type(screen.getByLabelText(/^cep/i), '355000001')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('masks the CEP when the country is Brasil', async () => {
      const { user } = renderForm()
      const country = screen.getByLabelText(/^país/i)

      await user.clear(country)
      await user.type(country, 'Brasil')
      await user.type(screen.getByLabelText(/^cep/i), '35500000')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('keeps a foreign postal code as typed and sends it as is', async () => {
      const { onSubmit, user } = renderForm()
      const country = screen.getByLabelText(/^país/i)

      await user.type(screen.getByLabelText(/^nome completo/i), 'João Lisboa')
      await user.clear(country)
      await user.type(country, 'Portugal')
      await user.type(screen.getByLabelText(/^cep/i), '1000-001')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('1000-001')
      await user.click(save_button())
      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].endereco).toMatchObject({
        cep: '1000-001',
        pais_residencia: 'Portugal',
      })
    })

    it('keeps the CEP text when the country changes from Brasil to another', async () => {
      const { user } = renderForm()
      const country = screen.getByLabelText(/^país/i)
      await user.clear(country)
      await user.type(country, 'Brasil')
      await user.type(screen.getByLabelText(/^cep/i), '35500000')

      await user.clear(country)
      await user.type(country, 'Portugal')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    })

    it('re-applies the mask when the country goes back to Brasil', async () => {
      const { user } = renderForm()
      const country = screen.getByLabelText(/^país/i)
      await user.clear(country)
      await user.type(country, 'Portugal')
      await user.type(screen.getByLabelText(/^cep/i), '35500000')
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500000')

      await user.clear(country)
      await user.type(country, 'Brasil')

      expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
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
          },
        },
      })

      expect(screen.getByLabelText(/^telefone/i)).toHaveValue('+14155550100')
      expect(screen.getByLabelText(/^cep/i)).toHaveValue('1000-001')
    })
  })
})
