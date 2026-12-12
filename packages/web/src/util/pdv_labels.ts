import type {
  PdvComandaStatus,
  PdvHospedeSituacao,
  PdvMesaStatus,
  PdvNfceStatus,
} from '@/types/pdv'

export const HOSPEDE_SITUACAO_LABEL: Record<PdvHospedeSituacao, string> = {
  hospedado: 'Hospedado',
  checkout_previsto_hoje: 'Check-out previsto hoje',
}

export const MESA_STATUS_LABEL: Record<PdvMesaStatus, string> = {
  livre: 'Livre',
  ocupada: 'Ocupada',
}

export const COMANDA_STATUS_LABEL: Record<PdvComandaStatus, string> = {
  aberta: 'Aberta',
  finalizada: 'Finalizada',
  cancelada: 'Cancelada',
}

export const NFCE_STATUS_LABEL: Record<PdvNfceStatus, string> = {
  indisponivel: 'NFC-e indisponível',
  pendente: 'NFC-e pendente',
  autorizada: 'NFC-e autorizada',
  rejeitada: 'NFC-e rejeitada',
  cancelada: 'NFC-e cancelada',
}
