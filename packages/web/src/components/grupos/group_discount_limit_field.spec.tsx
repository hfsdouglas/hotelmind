import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { GroupDiscountLimitField } from './group_discount_limit_field'

function Harness({
  initial = 0,
  onChange,
  disabled,
  error,
}: {
  initial?: number
  onChange?: (value: number) => void
  disabled?: boolean
  error?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <GroupDiscountLimitField
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
      disabled={disabled}
      error={error}
    />
  )
}

describe('GroupDiscountLimitField', () => {
  it('renders the "Limite Desc. (%)" field with 0 as the default value', () => {
    render(<Harness />)

    expect(screen.getByLabelText('Limite Desc. (%)')).toHaveDisplayValue('0')
  })

  it('shows the informed value', () => {
    render(<Harness initial={15} />)

    expect(screen.getByLabelText('Limite Desc. (%)')).toHaveDisplayValue('15')
  })

  it('calls onChange with the typed number', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)

    const input = screen.getByLabelText('Limite Desc. (%)')
    await user.clear(input)
    await user.type(input, '15')

    expect(onChange).toHaveBeenLastCalledWith(15)
  })

  it('accepts decimal values', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)

    const input = screen.getByLabelText('Limite Desc. (%)')
    await user.clear(input)
    await user.type(input, '12.5')

    expect(onChange).toHaveBeenLastCalledWith(12.5)
  })

  it('is disabled when disabled', () => {
    render(<Harness disabled />)

    expect(screen.getByLabelText('Limite Desc. (%)')).toBeDisabled()
  })

  it('shows the validation error message', () => {
    render(<Harness error="O limite deve estar entre 0 e 100." />)

    expect(
      screen.getByText('O limite deve estar entre 0 e 100.')
    ).toBeInTheDocument()
  })
})
