import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from './search_bar'

describe('SearchBar', () => {
  it('renders an input with the given placeholder', () => {
    render(
      <SearchBar value="" onSearch={vi.fn()} placeholder="Buscar grupos..." />
    )
    expect(screen.getByPlaceholderText('Buscar grupos...')).toBeInTheDocument()
  })

  it('uses default placeholder when none is provided', () => {
    render(<SearchBar value="" onSearch={vi.fn()} />)
    expect(screen.getByPlaceholderText('Pesquisar...')).toBeInTheDocument()
  })

  it('initializes input with the given value', () => {
    render(<SearchBar value="hotel" onSearch={vi.fn()} />)
    expect(screen.getByDisplayValue('hotel')).toBeInTheDocument()
  })

  it('calls onSearch with the current input value when the form is submitted', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchBar value="" onSearch={onSearch} />)

    await user.type(screen.getByRole('textbox'), 'plaza')
    await user.click(screen.getByRole('button', { name: /pesquisar/i }))

    expect(onSearch).toHaveBeenCalledWith('plaza')
  })

  it('does not call onSearch on simple input changes (only on submit)', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchBar value="" onSearch={onSearch} />)

    await user.type(screen.getByRole('textbox'), 'abc')

    expect(onSearch).not.toHaveBeenCalled()
  })

  it('synchronizes input when value prop changes externally', () => {
    const { rerender } = render(
      <SearchBar value="inicial" onSearch={vi.fn()} />
    )
    expect(screen.getByDisplayValue('inicial')).toBeInTheDocument()

    rerender(<SearchBar value="atualizado" onSearch={vi.fn()} />)
    expect(screen.getByDisplayValue('atualizado')).toBeInTheDocument()

    rerender(<SearchBar value="" onSearch={vi.fn()} />)
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('renders a clear button only when input has text and clears on click', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchBar value="praia" onSearch={onSearch} />)

    const clearButton = screen.getByRole('button', { name: 'Limpar pesquisa' })
    expect(clearButton).toBeInTheDocument()

    await user.click(clearButton)

    expect(onSearch).toHaveBeenCalledWith('')
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(
      screen.queryByRole('button', { name: 'Limpar pesquisa' })
    ).not.toBeInTheDocument()
  })

  describe('addon slot', () => {
    it('renders only the input and the submit button when no addon is given', () => {
      const { container } = render(<SearchBar value="" onSearch={vi.fn()} />)

      const form = container.querySelector('form') as HTMLFormElement
      expect(form.querySelector('[data-slot="search-bar-addon"]')).toBeNull()
      expect(within(form).getAllByRole('textbox')).toHaveLength(1)
      expect(within(form).getAllByRole('button')).toHaveLength(1)
      expect(
        within(form).getByRole('button', { name: /pesquisar/i })
      ).toBeInTheDocument()
    })

    it('renders the addon inside the form, between the input and the submit button', () => {
      const { container } = render(
        <SearchBar value="" onSearch={vi.fn()} addon={<span>extra</span>} />
      )

      const form = container.querySelector('form') as HTMLFormElement
      const input = screen.getByRole('textbox')
      const addon = screen.getByText('extra')
      const submit = screen.getByRole('button', { name: /pesquisar/i })

      const slot = addon.closest('[data-slot="search-bar-addon"]')
      expect(slot).not.toBeNull()
      expect(form).toContainElement(slot as HTMLElement)
      expect(
        input.compareDocumentPosition(addon) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        addon.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })

    it('does not call onSearch when a type="button" control inside the addon is clicked', async () => {
      const user = userEvent.setup()
      const onSearch = vi.fn()
      render(
        <SearchBar
          value=""
          onSearch={onSearch}
          addon={<button type="button">Abrir</button>}
        />
      )

      await user.click(screen.getByRole('button', { name: 'Abrir' }))

      expect(onSearch).not.toHaveBeenCalled()
    })
  })
})
