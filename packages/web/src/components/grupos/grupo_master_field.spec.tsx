import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GrupoMasterField } from './grupo_master_field'

describe('GrupoMasterField', () => {
  it('renders a Master radio group with Sim and Não options', () => {
    render(<GrupoMasterField value="N" onChange={() => {}} />)

    const group = screen.getByRole('radiogroup', { name: 'Master' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Sim' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Não' })).toBeInTheDocument()
  })

  it('checks Não when value is N', () => {
    render(<GrupoMasterField value="N" onChange={() => {}} />)

    expect(screen.getByRole('radio', { name: 'Não' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Sim' })).not.toBeChecked()
  })

  it('checks Sim when value is S', () => {
    render(<GrupoMasterField value="S" onChange={() => {}} />)

    expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Não' })).not.toBeChecked()
  })

  it('calls onChange with S when Sim is clicked', async () => {
    const onChange = vi.fn()
    render(<GrupoMasterField value="N" onChange={onChange} />)

    await userEvent.click(screen.getByRole('radio', { name: 'Sim' }))

    expect(onChange).toHaveBeenCalledWith('S')
  })

  it('calls onChange with N when Não is clicked', async () => {
    const onChange = vi.fn()
    render(<GrupoMasterField value="S" onChange={onChange} />)

    await userEvent.click(screen.getByRole('radio', { name: 'Não' }))

    expect(onChange).toHaveBeenCalledWith('N')
  })

  it('disables both radios when disabled', () => {
    render(<GrupoMasterField value="N" onChange={() => {}} disabled />)

    expect(screen.getByRole('radio', { name: 'Sim' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'Não' })).toBeDisabled()
  })
})
