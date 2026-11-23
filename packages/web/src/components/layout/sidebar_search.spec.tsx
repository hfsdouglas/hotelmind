import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SidebarSearch } from './sidebar_search'

function setup(initial = '') {
  const onChange = vi.fn()
  const onClear = vi.fn()
  const onParentKeyDown = vi.fn()
  const onSubmit = vi.fn()

  function Harness() {
    const [value, setValue] = useState(initial)
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: observes propagation only
      <div onKeyDown={onParentKeyDown} onSubmit={onSubmit}>
        <SidebarSearch
          value={value}
          onChange={v => {
            setValue(v)
            onChange(v)
          }}
          onClear={onClear}
        />
      </div>
    )
  }

  render(<Harness />)
  return { onChange, onClear, onParentKeyDown, onSubmit }
}

describe('SidebarSearch', () => {
  it('renders a searchbox named "Filtrar menu" with its placeholder', () => {
    setup()

    const box = screen.getByRole('searchbox', { name: 'Filtrar menu' })
    expect(box).toHaveAttribute('placeholder', 'Buscar no menu')
  })

  it('renders no button and no form', () => {
    const { container } = render(
      <SidebarSearch value="" onChange={vi.fn()} onClear={vi.fn()} />
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('form')).toBeNull()
  })

  it('calls onChange with the current text on every keystroke', async () => {
    const user = userEvent.setup()
    const { onChange } = setup()

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      'cal'
    )

    expect(onChange.mock.calls.map(c => c[0])).toEqual(['c', 'ca', 'cal'])
  })

  it('does nothing on Enter', async () => {
    const user = userEvent.setup()
    const { onClear, onSubmit } = setup('abc')

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      '{Enter}'
    )

    expect(onClear).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('calls onClear once on Escape without propagating the keydown', async () => {
    const user = userEvent.setup()
    const { onClear, onParentKeyDown } = setup('abc')

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      '{Escape}'
    )

    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onParentKeyDown).not.toHaveBeenCalled()
  })

  it('uses the sidebar primary menu tokens, never hardcoded colors', () => {
    const { container } = render(
      <SidebarSearch value="" onChange={vi.fn()} onClear={vi.fn()} />
    )
    const box = screen.getByRole('searchbox', { name: 'Filtrar menu' })
    const icon = container.querySelector('svg[aria-hidden="true"]')

    for (const cls of [
      'bg-primary-deeper',
      'border-primary',
      'text-primary-foreground',
      'placeholder:text-primary-foreground/60',
    ]) {
      expect(box).toHaveClass(cls)
    }
    expect(box.className).toMatch(/focus-visible:ring-primary-foreground/)
    expect(icon).toHaveClass('text-primary-foreground/70')
    const all = `${box.className} ${icon?.getAttribute('class') ?? ''}`
    expect(all).not.toMatch(/white|gray-|slate-|#/)
  })
})
