import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CnpjInput, type CnpjInputProps } from './cnpj_input'

/** Controlled harness: the form value is always digits. */
function ControlledCnpjInput({
  initial = '',
  onChange,
  ...props
}: Partial<CnpjInputProps> & { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <label htmlFor="cnpj">CNPJ</label>
      <CnpjInput
        id="cnpj"
        value={value}
        onChange={digits => {
          setValue(digits)
          onChange?.(digits)
        }}
        {...props}
      />
      <output data-testid="form-value">{value}</output>
    </>
  )
}

describe('CnpjInput', () => {
  it('shows the digits value with the CNPJ mask', () => {
    render(<ControlledCnpjInput initial="19131243000197" />)

    expect(screen.getByLabelText('CNPJ')).toHaveValue('19.131.243/0001-97')
  })

  it('masks progressively while typing and emits only digits', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ControlledCnpjInput onChange={onChange} />)

    await user.type(screen.getByLabelText('CNPJ'), '19131243')

    expect(screen.getByLabelText('CNPJ')).toHaveValue('19.131.243')
    expect(onChange).toHaveBeenLastCalledWith('19131243')
    expect(screen.getByTestId('form-value')).toHaveTextContent(/^19131243$/)
  })

  it('ignores letters and stops at 14 digits', async () => {
    const user = userEvent.setup()
    render(<ControlledCnpjInput />)

    await user.type(screen.getByLabelText('CNPJ'), '19a131243000197999')

    expect(screen.getByLabelText('CNPJ')).toHaveValue('19.131.243/0001-97')
    expect(screen.getByTestId('form-value')).toHaveTextContent(
      /^19131243000197$/
    )
  })

  it('calls onComplete once with the digits when the 14th digit is typed', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<ControlledCnpjInput onComplete={onComplete} />)
    const input = screen.getByLabelText('CNPJ')

    await user.type(input, '1913124300019')
    expect(onComplete).not.toHaveBeenCalled()

    await user.type(input, '7')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenCalledWith('19131243000197')
  })

  it('calls onComplete when a masked CNPJ is pasted', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<ControlledCnpjInput onComplete={onComplete} />)

    await user.click(screen.getByLabelText('CNPJ'))
    await user.paste('19.131.243/0001-97')

    expect(onComplete).toHaveBeenCalledWith('19131243000197')
    expect(screen.getByLabelText('CNPJ')).toHaveValue('19.131.243/0001-97')
  })

  it('does not call onComplete for an initial complete value', () => {
    const onComplete = vi.fn()
    render(
      <ControlledCnpjInput initial="19131243000197" onComplete={onComplete} />
    )

    expect(onComplete).not.toHaveBeenCalled()
  })

  it('does not call onComplete when the complete value changes from outside', () => {
    const onComplete = vi.fn()
    const { rerender } = render(
      <CnpjInput value="" onChange={vi.fn()} onComplete={onComplete} />
    )

    rerender(
      <CnpjInput
        value="19131243000197"
        onChange={vi.fn()}
        onComplete={onComplete}
      />
    )

    expect(onComplete).not.toHaveBeenCalled()
  })

  it('calls onComplete again after the user erases a digit and types it back', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(
      <ControlledCnpjInput initial="19131243000197" onComplete={onComplete} />
    )
    const input = screen.getByLabelText('CNPJ')

    await user.click(input)
    await user.keyboard('{End}{Backspace}')
    expect(onComplete).not.toHaveBeenCalled()

    await user.keyboard('7')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenCalledWith('19131243000197')
  })

  it('is a numeric input limited to the masked length', () => {
    render(<ControlledCnpjInput />)
    const input = screen.getByLabelText('CNPJ')

    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveAttribute('maxlength', '18')
  })

  it('marks the field busy while loading', () => {
    const { rerender } = render(
      <CnpjInput aria-label="CNPJ" value="" onChange={vi.fn()} />
    )
    expect(screen.getByLabelText('CNPJ')).not.toHaveAttribute(
      'aria-busy',
      'true'
    )

    rerender(
      <CnpjInput aria-label="CNPJ" value="" onChange={vi.fn()} loading />
    )

    expect(screen.getByLabelText('CNPJ')).toHaveAttribute('aria-busy', 'true')
  })

  it('stays editable while loading', async () => {
    const user = userEvent.setup()
    render(<ControlledCnpjInput loading />)

    await user.type(screen.getByLabelText('CNPJ'), '19')

    expect(screen.getByLabelText('CNPJ')).toHaveValue('19')
  })

  it('forwards the ref and extra input props', () => {
    const ref = createRef<HTMLInputElement>()
    render(
      <CnpjInput
        ref={ref}
        aria-label="CNPJ"
        aria-invalid
        disabled
        value=""
        onChange={vi.fn()}
      />
    )
    const input = screen.getByLabelText('CNPJ')

    expect(ref.current).toBe(input)
    expect(input).toBeDisabled()
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })
})
