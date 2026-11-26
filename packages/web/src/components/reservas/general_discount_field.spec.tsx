import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GeneralDiscountField } from './general_discount_field'

function make_props(
  overrides: Partial<React.ComponentProps<typeof GeneralDiscountField>> = {}
) {
  return {
    type: 'percentual' as const,
    value: 0,
    onChangeType: vi.fn(),
    onChangeValue: vi.fn(),
    coupon: '',
    onChangeCoupon: vi.fn(),
    ...overrides,
  }
}

describe('GeneralDiscountField', () => {
  it('renders the general discount field with the current value', () => {
    render(<GeneralDiscountField {...make_props({ value: 10 })} />)

    expect(screen.getByLabelText('Desconto geral')).toHaveDisplayValue('10')
  })

  it('renders the double button R$ | % with % pressed by default', () => {
    render(<GeneralDiscountField {...make_props()} />)

    expect(screen.getByRole('button', { name: '%' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('button', { name: 'R$' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })

  it('presses R$ when the type is valor', () => {
    render(<GeneralDiscountField {...make_props({ type: 'valor' })} />)

    expect(screen.getByRole('button', { name: 'R$' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  it('calls onChangeType with valor when R$ is clicked and percentual when % is clicked', async () => {
    const onChangeType = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(
      <GeneralDiscountField {...make_props({ onChangeType })} />
    )

    await user.click(screen.getByRole('button', { name: 'R$' }))
    expect(onChangeType).toHaveBeenLastCalledWith('valor')

    rerender(
      <GeneralDiscountField {...make_props({ onChangeType, type: 'valor' })} />
    )
    await user.click(screen.getByRole('button', { name: '%' }))
    expect(onChangeType).toHaveBeenLastCalledWith('percentual')
  })

  it('calls onChangeValue with the typed number', async () => {
    const onChangeValue = vi.fn()
    const user = userEvent.setup()
    render(<GeneralDiscountField {...make_props({ onChangeValue })} />)

    const field = screen.getByLabelText('Desconto geral')
    await user.clear(field)
    await user.type(field, '12')

    expect(onChangeValue).toHaveBeenLastCalledWith(12)
  })

  it('renders the coupon field beside the general discount, after it', () => {
    render(<GeneralDiscountField {...make_props()} />)

    const discount = screen.getByLabelText('Desconto geral')
    const coupon = screen.getByLabelText('Cupom de desconto')
    expect(
      discount.compareDocumentPosition(coupon) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('limits the coupon to 50 characters and reports changes', async () => {
    const onChangeCoupon = vi.fn()
    const user = userEvent.setup()
    render(<GeneralDiscountField {...make_props({ onChangeCoupon })} />)

    const coupon = screen.getByLabelText('Cupom de desconto')
    expect(coupon).toHaveAttribute('maxlength', '50')

    await user.type(coupon, 'V')
    expect(onChangeCoupon).toHaveBeenLastCalledWith('V')
  })

  it('shows the validation error', () => {
    render(
      <GeneralDiscountField
        {...make_props({ error: 'O desconto excede o valor bruto.' })}
      />
    )

    expect(
      screen.getByText('O desconto excede o valor bruto.')
    ).toBeInTheDocument()
  })

  it('disables the amount and the toggle (but not the coupon) when disabled', () => {
    render(<GeneralDiscountField {...make_props({ disabled: true })} />)

    expect(screen.getByLabelText('Desconto geral')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'R$' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '%' })).toBeDisabled()
    expect(screen.getByLabelText('Cupom de desconto')).toBeEnabled()
  })
})
