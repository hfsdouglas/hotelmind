export const PARAM_CHECK_IN_DE = 'check_in_de'
export const PARAM_CHECK_IN_ATE = 'check_in_ate'

export type CampoPeriodo = typeof PARAM_CHECK_IN_DE | typeof PARAM_CHECK_IN_ATE

export interface PeriodoCheckIn {
  check_in_de: string | undefined
  check_in_ate: string | undefined
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function periodo_mes_atual(hoje: Date): PeriodoCheckIn {
  const ano = hoje.getFullYear()
  const mes = hoje.getMonth()
  const ultimo = new Date(ano, mes + 1, 0).getDate()
  return {
    check_in_de: `${ano}-${pad(mes + 1)}-01`,
    check_in_ate: `${ano}-${pad(mes + 1)}-${pad(ultimo)}`,
  }
}

export function is_data_iso_valida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const [ano, mes, dia] = valor.split('-').map(Number)
  const d = new Date(ano, mes - 1, dia)
  return (
    d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia
  )
}

export function resolver_periodo_check_in(
  raw: { de: string | null; ate: string | null },
  hoje: Date
): PeriodoCheckIn {
  if (raw.de === null && raw.ate === null) return periodo_mes_atual(hoje)
  const de = raw.de || undefined
  const ate = raw.ate || undefined
  const invalido =
    (de !== undefined && !is_data_iso_valida(de)) ||
    (ate !== undefined && !is_data_iso_valida(ate)) ||
    (de !== undefined && ate !== undefined && de > ate)
  if (invalido) return periodo_mes_atual(hoje)
  return { check_in_de: de, check_in_ate: ate }
}

export function ajustar_periodo(
  atual: PeriodoCheckIn,
  campo: CampoPeriodo,
  valor: string
): PeriodoCheckIn {
  const novo = valor || undefined
  const proximo: PeriodoCheckIn = { ...atual, [campo]: novo }
  if (
    novo !== undefined &&
    proximo.check_in_de !== undefined &&
    proximo.check_in_ate !== undefined &&
    proximo.check_in_de > proximo.check_in_ate
  ) {
    const outro =
      campo === PARAM_CHECK_IN_DE ? PARAM_CHECK_IN_ATE : PARAM_CHECK_IN_DE
    proximo[outro] = novo
  }
  return proximo
}
