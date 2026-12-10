import type { QuartoDisponivel } from '@hotelmind/contracts'
import {
  Badge,
  DatePicker,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@hotelmind/ui'
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  DollarSign,
  Handshake,
  Info,
  Mail,
  PawPrint,
  Phone,
  User,
  Users,
  Utensils,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Controller } from 'react-hook-form'
import { ContactLookupSpinner } from '@/components/hospedes/contact_lookup_spinner'
import { HospedeSearchButton } from '@/components/hospedes/hospede_search_button'
import { HospedeVinculadoIndicator } from '@/components/hospedes/hospede_vinculado_indicator'
import { DailyDiscountSection } from '@/components/reservas/daily_discount_section'
import { ModalConflitoReserva } from '@/components/reservas/modal_conflito_reserva'
import { useVinculoHospedeForm } from '@/hooks/use_hospede_link_form'
import { useHotelConfiguracao } from '@/hooks/use_hotel_configuracao'
import type { useNovaReservaForm } from '@/hooks/use_nova_reserva_form'
import { useNovaReservaOpcoes } from '@/hooks/use_nova_reserva_opcoes'
import { usePhoneMask } from '@/hooks/use_phone_mask'
import type { QuartoPreferido } from '@/types/calendar_range_selection'

function enumerateNights(checkIn: string, checkOut: string): string[] {
  if (!checkIn || !checkOut || checkIn >= checkOut) return []
  const nights: string[] = []
  const [sy, sm, sd] = checkIn.split('-').map(Number)
  const current = new Date(Date.UTC(sy, sm - 1, sd))
  while (true) {
    const iso = current.toISOString().slice(0, 10)
    if (iso >= checkOut) break
    nights.push(iso)
    current.setUTCDate(current.getUTCDate() + 1)
  }
  return nights
}

function formatarDataBR(dataIso: string) {
  if (!dataIso) return ''
  const dateOnly = dataIso.split('T')[0]
  const [ano, mes, dia] = dateOnly.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

function formatarMoeda(valor: string | number) {
  const num = typeof valor === 'string' ? Number(valor) : valor
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num || 0)
}

interface NovaReservaFormFieldsProps {
  controller: ReturnType<typeof useNovaReservaForm>
  quartoPreferido?: QuartoPreferido
}

export function NovaReservaFormFields({
  controller,
  quartoPreferido,
}: NovaReservaFormFieldsProps) {
  const phoneMask = usePhoneMask()
  const {
    form,
    conflito,
    fecharConflito,
    selecionarAlternativa,
    discountControl,
    setNights,
    acceptsPets,
  } = controller
  const { data: hotelConfig } = useHotelConfiguracao()
  const freeAgeLimit = hotelConfig?.limite_idade_crianca_gratis
  const childrenLabel =
    freeAgeLimit !== undefined
      ? `Crianças (grátis até ${freeAgeLimit} anos)`
      : 'Crianças'
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string>('')

  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = form

  const vinculoHospede = useVinculoHospedeForm({
    setValue,
    fields: {
      nome: 'titular_nome',
      telefone: 'titular_telefone',
      email: 'titular_email',
      hospede_id: 'hospede_id',
    },
  })

  const checkIn = watch('check_in')
  const checkOut = watch('check_out')
  const adultos = watch('quantidade_adultos') || 1
  const criancas = watch('quantidade_criancas') || 0
  const totalPessoas = adultos + criancas
  const regimeId = watch('regime_alimentacao_id')
  const quartoIdSelecionado = watch('quarto_id')
  const parceiroId = watch('parceiro_comercial_id') ?? ''

  const nights = useMemo(
    () => enumerateNights(checkIn, checkOut),
    [checkIn, checkOut]
  )

  const {
    regimes,
    carregandoRegimes,
    erroRegimes,
    parceiros,
    disponiveis,
    podeConsultar,
    carregandoDisponibilidade,
  } = useNovaReservaOpcoes({
    checkIn,
    checkOut,
    regimeId,
    totalPessoas,
    parceiroId,
    quartoPreferidoId: quartoPreferido?.id,
  })

  const preferidoDisponivel = quartoPreferido
    ? disponiveis.some(q => q.quarto_id === quartoPreferido.id)
    : false
  const disponibilidadeCarregada = podeConsultar && !carregandoDisponibilidade

  useEffect(() => {
    if (!quartoPreferido || !disponibilidadeCarregada) return
    if (quartoIdSelecionado) return
    if (!preferidoDisponivel) return
    setValue('quarto_id', quartoPreferido.id, { shouldValidate: true })
  }, [
    quartoPreferido,
    disponibilidadeCarregada,
    quartoIdSelecionado,
    preferidoDisponivel,
    setValue,
  ])

  const regimeAutoSelecionado = useRef(false)
  const periodoValido = Boolean(checkIn && checkOut && checkIn < checkOut)
  const primeiroRegimeId = regimes[0]?.id

  useEffect(() => {
    if (regimeAutoSelecionado.current) return
    if (!quartoPreferido || !periodoValido) return
    if (carregandoRegimes || erroRegimes || !primeiroRegimeId) return
    if (regimeId) return
    regimeAutoSelecionado.current = true
    setValue('regime_alimentacao_id', primeiroRegimeId, {
      shouldValidate: true,
    })
  }, [
    quartoPreferido,
    periodoValido,
    carregandoRegimes,
    erroRegimes,
    primeiroRegimeId,
    regimeId,
    setValue,
  ])

  const mostrarAvisoPreferida =
    Boolean(quartoPreferido) &&
    disponibilidadeCarregada &&
    !preferidoDisponivel &&
    !quartoIdSelecionado

  // Agrupamento de suítes por categoria
  const categoriasComSuites = useMemo(() => {
    const mapa = new Map<
      string,
      {
        categoria_id: string
        categoria_nome: string
        suites: QuartoDisponivel[]
        valor_total: string
        limite_hospedes: number
      }
    >()

    for (const suite of disponiveis) {
      const key = suite.categoria_nome
      if (!mapa.has(key)) {
        mapa.set(key, {
          categoria_id: suite.categoria_id || '',
          categoria_nome: suite.categoria_nome,
          suites: [],
          valor_total: suite.valor_total,
          limite_hospedes: suite.limite_hospedes,
        })
      }
      mapa.get(key)?.suites.push(suite)
    }

    return Array.from(mapa.values())
  }, [disponiveis])

  // Identifica a suíte selecionada
  const quartoSelecionado = disponiveis.find(
    q => q.quarto_id === quartoIdSelecionado
  )
  const regimeSelecionado = regimes.find(r => r.id === regimeId)

  const roomNights = useMemo(
    () =>
      (quartoSelecionado?.nights ?? []).map(night => ({
        data: night.data,
        gross_value: Number(night.valor_diaria),
        tarifario_nome: night.tarifario_nome,
      })),
    [quartoSelecionado]
  )
  const nightsKey = roomNights.map(n => `${n.data}:${n.gross_value}`).join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: synced by content key
  useEffect(() => {
    setNights(roomNights)
  }, [nightsKey, setNights])

  const coupon = watch('cupom_desconto') ?? ''

  // Se a categoria selecionada ainda não foi definida ou mudou disponibilidade, sincroniza
  const categoriaAtiva = useMemo(() => {
    if (quartoSelecionado) {
      return quartoSelecionado.categoria_nome
    }
    if (
      categoriaSelecionada &&
      categoriasComSuites.some(c => c.categoria_nome === categoriaSelecionada)
    ) {
      return categoriaSelecionada
    }
    return categoriasComSuites[0]?.categoria_nome || ''
  }, [quartoSelecionado, categoriaSelecionada, categoriasComSuites])

  const suitesDaCategoria = useMemo(() => {
    return (
      categoriasComSuites.find(c => c.categoria_nome === categoriaAtiva)
        ?.suites || []
    )
  }, [categoriasComSuites, categoriaAtiva])
  return (
    <>
      <input type="hidden" {...register('regime_alimentacao_id')} />
      <input type="hidden" {...register('quarto_id')} />

      <div className="space-y-8">
        {/* PERÍODO E OCUPAÇÃO (ESPELHO DE ORÇAMENTOS) */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              Período e Hóspedes
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="check_in">Data de Check-in *</Label>
              <Controller
                control={control}
                name="check_in"
                render={({ field }) => (
                  <DatePicker
                    id="check_in"
                    value={field.value}
                    onChange={val => {
                      field.onChange(val)
                      setValue('quarto_id', '')
                    }}
                    placeholder="dd/mm/aaaa"
                  />
                )}
              />
              {errors.check_in && (
                <span className="block text-xs text-destructive">
                  {errors.check_in.message}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="check_out">Data de Check-out *</Label>
              <Controller
                control={control}
                name="check_out"
                render={({ field }) => (
                  <DatePicker
                    id="check_out"
                    value={field.value}
                    onChange={val => {
                      field.onChange(val)
                      setValue('quarto_id', '')
                    }}
                    placeholder="dd/mm/aaaa"
                  />
                )}
              />
              {errors.check_out && (
                <span className="block text-xs text-destructive">
                  {errors.check_out.message}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quantidade_adultos">Adultos *</Label>
              <div className="relative">
                <Users className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="quantidade_adultos"
                  type="number"
                  min={1}
                  className="pl-9 h-9"
                  {...register('quantidade_adultos', { valueAsNumber: true })}
                />
              </div>
              {errors.quantidade_adultos && (
                <span className="block text-xs text-destructive">
                  {errors.quantidade_adultos.message}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quantidade_criancas">{childrenLabel}</Label>
              <Input
                id="quantidade_criancas"
                type="number"
                min={0}
                className="h-9"
                {...register('quantidade_criancas', { valueAsNumber: true })}
              />
            </div>

            {acceptsPets && (
              <div className="space-y-1.5">
                <Label htmlFor="quantidade_pets">Pets (opcional)</Label>
                <div className="relative">
                  <PawPrint className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="quantidade_pets"
                    type="number"
                    min={0}
                    className="pl-9 h-9"
                    {...register('quantidade_pets', { valueAsNumber: true })}
                  />
                </div>
              </div>
            )}
          </div>

          {nights.length > 0 && (
            <div className="flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Período selecionado: {nights.length}{' '}
                {nights.length === 1 ? 'diária' : 'diárias'} (
                {formatarDataBR(checkIn)} até {formatarDataBR(checkOut)})
              </span>
            </div>
          )}
        </section>

        {/* PARCEIRO COMERCIAL */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Handshake className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              Parceiro Comercial
            </h2>
          </div>
          <div className="max-w-md space-y-1.5">
            <Label htmlFor="parceiro_comercial_id">
              Canal / Parceiro Comercial (Opcional)
            </Label>
            <Controller
              control={control}
              name="parceiro_comercial_id"
              render={({ field }) => (
                <Select
                  value={field.value || 'direta'}
                  onValueChange={val => {
                    field.onChange(val === 'direta' ? '' : val)
                    setValue('quarto_id', '')
                  }}
                >
                  <SelectTrigger id="parceiro_comercial_id" className="h-9">
                    <SelectValue placeholder="Selecione o canal ou parceiro" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direta">Reserva Direta</SelectItem>
                    {parceiros.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.razao_social}{' '}
                        {p.nome_fantasia ? `(${p.nome_fantasia})` : ''} -{' '}
                        {p.tipo_parceiro}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <p className="text-xs text-muted-foreground">
              Selecione caso a reserva seja intermediada por agência de viagens,
              operadora ou clube de turismo.
            </p>
          </div>
        </section>

        {/* REGIME DE ALIMENTAÇÃO (ESPELHO DE ORÇAMENTOS) */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Utensils className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              Regime de Alimentação
            </h2>
          </div>

          {carregandoRegimes ? (
            <p className="text-sm text-muted-foreground animate-pulse">
              {quartoPreferido
                ? 'Consultando regimes disponíveis para a suíte...'
                : 'Consultando regimes disponíveis...'}
            </p>
          ) : erroRegimes ? (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-lg border border-dashed border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
            >
              <Info className="h-5 w-5 shrink-0" />
              <p>Não foi possível carregar os regimes de alimentação.</p>
            </div>
          ) : regimes.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/30 p-4 text-sm text-muted-foreground">
              <Info className="h-5 w-5 shrink-0 text-muted-foreground" />
              <p>
                {quartoPreferido
                  ? 'Nenhum regime de alimentação disponível para esta suíte.'
                  : 'Nenhum regime de alimentação ativo cadastrado.'}
              </p>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-sm text-muted-foreground">
                Selecione o plano de refeições desejado para carregar as
                acomodações com tarifários vigentes:
              </p>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {regimes.map(regime => {
                  const isSelected = regimeId === regime.id
                  return (
                    <button
                      key={regime.id}
                      type="button"
                      onClick={() => {
                        setValue('regime_alimentacao_id', regime.id, {
                          shouldValidate: true,
                        })
                        setValue('quarto_id', '', { shouldValidate: true })
                      }}
                      className={`flex flex-col items-start rounded-lg border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                          : 'border-border hover:border-muted-foreground/40 bg-card'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-semibold text-foreground">
                          {regime.titulo}
                        </span>
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-foreground/10"
                          style={{ backgroundColor: regime.cor_pulseira }}
                          title={`Cor pulseira: ${regime.cor_pulseira}`}
                        />
                      </div>

                      {regime.descricao && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {regime.descricao}
                        </p>
                      )}

                      <div className="mt-3 flex w-full items-center justify-between">
                        {isSelected && (
                          <span className="text-xs font-semibold text-primary">
                            Selecionado ✓
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {errors.regime_alimentacao_id && (
            <span className="mt-2 block text-xs text-destructive">
              {errors.regime_alimentacao_id.message}
            </span>
          )}
        </section>

        {/* ACOMODAÇÃO HIERÁRQUICA (CATEGORIAS E NÚMERO DA SUÍTE) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <BedDouble className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">
                Acomodação
              </h2>
            </div>
            {carregandoDisponibilidade && (
              <span className="text-xs text-muted-foreground animate-pulse">
                Consultando disponibilidade e tarifas...
              </span>
            )}
          </div>

          {!podeConsultar ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/30 p-4 text-sm text-muted-foreground">
              <Info className="h-5 w-5 shrink-0 text-muted-foreground" />
              <p>
                Preencha o período e selecione o regime de alimentação para
                carregar as categorias e suítes disponíveis com tarifas
                vigentes.
              </p>
            </div>
          ) : categoriasComSuites.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4 text-sm text-amber-800 dark:text-amber-300">
              <Info className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                Nenhuma suíte disponível com capacidade para {totalPessoas}{' '}
                pessoa(s) e tarifa vigente no regime selecionado para o período
                informado (ou quantidade mínima de diárias do tarifário não
                atingida).
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. SELEÇÃO DA CATEGORIA */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  1º Escolha a categoria de acomodação:
                </p>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {categoriasComSuites.map(cat => {
                    const isSelected = categoriaAtiva === cat.categoria_nome

                    return (
                      <button
                        key={cat.categoria_nome}
                        type="button"
                        onClick={() => {
                          setCategoriaSelecionada(cat.categoria_nome)
                          // Se já havia uma suíte de outra categoria, limpa
                          if (
                            quartoSelecionado &&
                            quartoSelecionado.categoria_nome !==
                              cat.categoria_nome
                          ) {
                            setValue('quarto_id', '', { shouldValidate: true })
                          }
                        }}
                        className={`flex flex-col rounded-lg border p-4 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                            : 'border-border hover:border-primary/50 bg-card'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="font-semibold text-foreground">
                            {cat.categoria_nome}
                          </span>
                          <Badge
                            variant="outline"
                            className="border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300"
                          >
                            {cat.suites.length}{' '}
                            {cat.suites.length === 1
                              ? 'suíte livre'
                              : 'suítes livres'}
                          </Badge>
                        </div>

                        <div className="mt-3 space-y-1">
                          <div className="flex items-baseline gap-1 text-primary">
                            <span className="text-lg font-bold">
                              {formatarMoeda(cat.valor_total)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              / total ({nights.length}{' '}
                              {nights.length === 1 ? 'diária' : 'diárias'})
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Capacidade: até {cat.limite_hospedes} hóspede(s)
                          </p>
                        </div>

                        {isSelected && (
                          <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Categoria selecionada
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. SELEÇÃO DO NÚMERO DA SUÍTE DA CATEGORIA */}
              {categoriaAtiva && suitesDaCategoria.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground">
                    2º Selecione o número da suíte em{' '}
                    <strong className="text-foreground">
                      {categoriaAtiva}
                    </strong>
                    :
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {suitesDaCategoria.map(suite => {
                      const isSelected = quartoIdSelecionado === suite.quarto_id

                      return (
                        <button
                          key={suite.quarto_id}
                          type="button"
                          onClick={() => {
                            setValue('quarto_id', suite.quarto_id, {
                              shouldValidate: true,
                            })
                          }}
                          className={`flex items-center justify-between p-3 rounded-lg border text-left cursor-pointer transition-all ${
                            isSelected
                              ? 'border-primary ring-2 ring-primary/20 bg-primary/10'
                              : 'border-border hover:border-primary/50 bg-card'
                          }`}
                        >
                          <div>
                            <span className="font-bold text-sm text-foreground block">
                              Suíte {suite.identificacao}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              Até {suite.limite_hospedes} hóspedes
                            </span>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {mostrarAvisoPreferida && quartoPreferido && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-300"
            >
              <Info className="h-4 w-4 shrink-0" />
              <p>
                A suíte {quartoPreferido.identificacao} não está disponível para
                os critérios informados. Escolha outra suíte.
              </p>
            </div>
          )}

          {errors.quarto_id && (
            <span className="mt-2 block text-xs text-destructive">
              {errors.quarto_id.message}
            </span>
          )}
        </section>

        {/* DAILY RATES AND DISCOUNTS */}
        <DailyDiscountSection
          control={discountControl}
          coupon={coupon}
          onChangeCoupon={value =>
            setValue('cupom_desconto', value, { shouldValidate: true })
          }
        />

        {/* RESUMO PROVISÓRIO SE SELECIONADO (ESPELHO DE ORÇAMENTOS) */}
        {quartoSelecionado && regimeSelecionado && nights.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              <div>
                <p className="font-bold text-foreground">
                  Proposta selecionada: Suíte {quartoSelecionado.identificacao}{' '}
                  ({quartoSelecionado.categoria_nome}) •{' '}
                  {regimeSelecionado.titulo}
                </p>
                <p className="text-xs text-muted-foreground">
                  {nights.length} {nights.length === 1 ? 'noite' : 'noites'} (
                  {formatarDataBR(checkIn)} a {formatarDataBR(checkOut)}) •{' '}
                  {totalPessoas} hóspede(s)
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground block uppercase font-medium">
                Total Estimado
              </span>
              <span className="text-xl font-extrabold text-primary">
                {formatarMoeda(quartoSelecionado.valor_total)}
              </span>
            </div>
          </div>
        )}

        {/* DADOS DO TITULAR */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <User className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              Dados do Titular da Reserva
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="titular_nome">Nome Completo *</Label>
              <div className="mt-1 flex gap-2">
                <div className="relative flex-1">
                  <User className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="titular_nome"
                    className="pl-9 h-9"
                    placeholder="Nome completo do responsável"
                    {...register('titular_nome')}
                  />
                </div>
                <HospedeSearchButton onSelect={vinculoHospede.select_hospede} />
              </div>
              {errors.titular_nome && (
                <span className="text-xs text-destructive">
                  {errors.titular_nome.message}
                </span>
              )}
            </div>

            <div>
              <Label htmlFor="titular_telefone">Celular / WhatsApp *</Label>
              <div className="relative mt-1">
                <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="titular_telefone"
                  className="pl-9 pr-9 h-9"
                  placeholder="(00) 00000-0000"
                  inputMode="tel"
                  aria-busy={vinculoHospede.is_phone_loading || undefined}
                  {...register('titular_telefone', {
                    onChange: e => {
                      setValue(
                        'titular_telefone',
                        phoneMask.mask(e.target.value),
                        {
                          shouldValidate: true,
                        }
                      )
                      vinculoHospede.phone_handlers.onChange(e)
                    },
                    onBlur: e => vinculoHospede.phone_handlers.onBlur(e),
                  })}
                />
                {vinculoHospede.is_phone_loading && <ContactLookupSpinner />}
              </div>
              {errors.titular_telefone && (
                <span className="text-xs text-destructive">
                  {errors.titular_telefone.message}
                </span>
              )}
            </div>

            <div>
              <Label htmlFor="titular_email">E-mail</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="titular_email"
                  type="email"
                  className="pl-9 pr-9 h-9"
                  placeholder="cliente@exemplo.com"
                  aria-busy={vinculoHospede.is_email_loading || undefined}
                  {...register('titular_email', {
                    onChange: e => vinculoHospede.email_handlers.onChange(e),
                  })}
                />
                {vinculoHospede.is_email_loading && <ContactLookupSpinner />}
              </div>
              {errors.titular_email && (
                <span className="text-xs text-destructive">
                  {errors.titular_email.message}
                </span>
              )}
            </div>

            {vinculoHospede.hospede_vinculado && (
              <div className="sm:col-span-3">
                <HospedeVinculadoIndicator
                  hospede={vinculoHospede.hospede_vinculado}
                  onUnlink={vinculoHospede.unlink}
                />
              </div>
            )}

            <div className="sm:col-span-3 space-y-1.5">
              <Label htmlFor="observacoes">
                Informações Adicionais / Observações Internas
              </Label>
              <Textarea
                id="observacoes"
                rows={3}
                placeholder="Ex.: Solicitação de berço, restrições alimentares, horário estimado de chegada..."
                className="w-full resize-none"
                {...register('observacoes')}
              />
            </div>
          </div>
        </section>
      </div>

      <ModalConflitoReserva
        open={conflito.open}
        onOpenChange={open => {
          if (!open) fecharConflito()
        }}
        mensagem={conflito.mensagem}
        alternativas={conflito.alternativas}
        onSelectAlternativa={selecionarAlternativa}
      />
    </>
  )
}
