import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GroupPermissionsSection } from './group_permissions_section'

const LABEL =
  'Os usuários podem conceder desconto ilimitado no orçamento e na reserva'

describe('GroupPermissionsSection', () => {
  it('renders the "Permissões" section heading', () => {
    render(<GroupPermissionsSection value={false} onChange={() => {}} />)

    expect(
      screen.getByRole('heading', { name: 'Permissões' })
    ).toBeInTheDocument()
  })

  it('renders the unlimited discount checkbox unchecked when value is false', () => {
    render(<GroupPermissionsSection value={false} onChange={() => {}} />)

    expect(screen.getByRole('checkbox', { name: LABEL })).not.toBeChecked()
  })

  it('renders the checkbox checked when value is true', () => {
    render(<GroupPermissionsSection value onChange={() => {}} />)

    expect(screen.getByRole('checkbox', { name: LABEL })).toBeChecked()
  })

  it('calls onChange with true when the checkbox is checked', async () => {
    const onChange = vi.fn()
    render(<GroupPermissionsSection value={false} onChange={onChange} />)

    await userEvent.click(screen.getByRole('checkbox', { name: LABEL }))

    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('calls onChange with false when the checkbox is unchecked', async () => {
    const onChange = vi.fn()
    render(<GroupPermissionsSection value onChange={onChange} />)

    await userEvent.click(screen.getByRole('checkbox', { name: LABEL }))

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('disables the checkbox when disabled', () => {
    render(
      <GroupPermissionsSection value={false} onChange={() => {}} disabled />
    )

    expect(screen.getByRole('checkbox', { name: LABEL })).toBeDisabled()
  })
})
