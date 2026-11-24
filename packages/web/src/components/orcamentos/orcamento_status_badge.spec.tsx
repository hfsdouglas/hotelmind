import type { OrcamentoStatus } from '@hotelmind/contracts'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OrcamentoStatusBadge } from './orcamento_status_badge'

describe('OrcamentoStatusBadge', () => {
  it.each([
    ['pendente', 'Pendente'],
    ['aprovado', 'Aprovado'],
    ['cancelado', 'Cancelado'],
    ['expirado', 'Expirado'],
    ['convertido', 'Convertido'],
  ] as Array<
    [OrcamentoStatus, string]
  >)('exibe o rótulo "%s" como "%s"', (status, rotulo) => {
    render(<OrcamentoStatusBadge status={status} />)

    expect(screen.getByText(rotulo)).toBeInTheDocument()
  })

  it('exibe a reserva vinculada em um orçamento convertido', () => {
    render(
      <OrcamentoStatusBadge
        status="convertido"
        reserva={{ id: 'res-1', codigo: 'RES-0001' }}
      />
    )

    expect(screen.getByText('Convertido')).toBeInTheDocument()
    expect(screen.getByText('Reserva RES-0001')).toBeInTheDocument()
  })

  it('não exibe linha de reserva quando não há reserva vinculada', () => {
    render(<OrcamentoStatusBadge status="pendente" reserva={null} />)

    expect(screen.queryByText(/^Reserva /)).not.toBeInTheDocument()
  })
})
