export const PARAM_CHECK_IN_DE = 'check_in_de'
export const PARAM_CHECK_IN_ATE = 'check_in_ate'

export type CampoPeriodo = typeof PARAM_CHECK_IN_DE | typeof PARAM_CHECK_IN_ATE

export interface PeriodoCheckIn {
  check_in_de: string
  check_in_ate: string
}

export const LIMITE_DIAS_PERIODO = 30
const MS_DIA = 86_400_000

function para_utc(iso: string): number {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return Date.UTC(ano, mes - 1, dia)
}

function somar_dias(iso: string, dias: number): string {
  const d = new Date(para_utc(iso) + dias * MS_DIA)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

function dias_entre(de: string, ate: string): number {
  return Math.round((para_utc(ate) - para_utc(de)) / MS_DIA)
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
  raw: { de?: string | null; ate?: string | null },
  hoje: Date
): PeriodoCheckIn {
  const de = raw.de || undefined
  const ate = raw.ate || undefined
  if (de === undefined && ate === undefined) return periodo_mes_atual(hoje)
  if (
    (de !== undefined && !is_data_iso_valida(de)) ||
    (ate !== undefined && !is_data_iso_valida(ate))
  ) {
    return periodo_mes_atual(hoje)
  }
  if (de !== undefined && ate !== undefined) {
    const span = dias_entre(de, ate)
    if (span < 0 || span > LIMITE_DIAS_PERIODO) return periodo_mes_atual(hoje)
    return { check_in_de: de, check_in_ate: ate }
  }
  if (de !== undefined) {
    return {
      check_in_de: de,
      check_in_ate: somar_dias(de, LIMITE_DIAS_PERIODO),
    }
  }
  const fim = ate as string
  return {
    check_in_de: somar_dias(fim, -LIMITE_DIAS_PERIODO),
    check_in_ate: fim,
  }
}

export function ajustar_periodo(
  atual: PeriodoCheckIn,
  campo: CampoPeriodo,
  valor: string
): PeriodoCheckIn {
  const outro =
    campo === PARAM_CHECK_IN_DE ? PARAM_CHECK_IN_ATE : PARAM_CHECK_IN_DE
  const sinal = campo === PARAM_CHECK_IN_DE ? 1 : -1

  if (!valor) return atual

  const proximo: PeriodoCheckIn = { ...atual, [campo]: valor }
  if (proximo.check_in_de > proximo.check_in_ate) {
    proximo[outro] = valor
    return proximo
  }
  if (
    dias_entre(proximo.check_in_de, proximo.check_in_ate) > LIMITE_DIAS_PERIODO
  ) {
    proximo[outro] = somar_dias(valor, sinal * LIMITE_DIAS_PERIODO)
  }
  return proximo
}
