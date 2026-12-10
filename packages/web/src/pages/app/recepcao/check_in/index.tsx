import type { Reserva } from '@hotelmind/contracts'
import type { Column } from '@hotelmind/ui'
import {
  Badge,
  Button,
  Label,
  ListPageLayout,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Filter, Handshake, X } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { CheckInDiaAcoes } from '@/components/reservas/check_in_dia_acoes'
import { SituacaoCheckInBadge } from '@/components/reservas/situacao_check_in_badge'
import { useCheckInReserva } from '@/hooks/use_check_in_reserva'
import { useCheckInsDoDia } from '@/hooks/use_check_ins_do_dia'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'
import { mask_phone } from '@/hooks/use_phone_mask'
import {
  data_hoje_iso,
  type SituacaoCheckIn,
  situacao_check_in,
} from '@/lib/check_in_dia'
import { rota_impressao_fnrh } from '@/lib/fnrh_impressao'

const LIMITE_API = 250

function formatarDataBR(dataIso: string) {
  const [ano, mes, dia] = dataIso.split('T')[0].split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

function abrir_em_nova_aba(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

function parse_situacao(valor: string | null): SituacaoCheckIn | undefined {
  return valor === 'pendente' || valor === 'realizado' ? valor : undefined
}

interface AvisoLimiteProps {
  options: ReturnType<typeof useCheckInsDoDia>
}

function AvisoLimite({ options }: AvisoLimiteProps) {
  const { data } = useQuery(options)
  if (!data || data.total_api <= LIMITE_API) return null
  return (
    <p
      role="alert"
      className="rounded-md border border-amber-300 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400"
    >
      Exibindo as primeiras 250 chegadas do dia; refine pela busca.
    </p>
  )
}

export function CheckInPage() {
  usePageTitle('Check-in')
  const { pagina, limite, busca, setParam, setParams, setPagina, isPending } =
    usePaginacao({ limite: 50 })
  const [searchParams] = useSearchParams()
  const situacao = parse_situacao(searchParams.get('situacao'))
  const fichas_pendentes = searchParams.get('fichas') === 'pendentes'

  const hoje = new Date()
  const hoje_iso = data_hoje_iso(hoje)
  const { realizarCheckIn } = useCheckInReserva({
    onSucesso: () => undefined,
    onNaoEncontrada: () => undefined,
    onTransicaoInvalida: () => undefined,
  })

  const query_options = useCheckInsDoDia({
    hoje: hoje_iso,
    busca,
    situacao,
    fichas_pendentes,
    pagina,
    limite,
  })

  const activeFiltersCount = [situacao, fichas_pendentes].filter(Boolean).length
  const tem_filtros = activeFiltersCount > 0 || busca !== ''

  const colunas: Column<Reserva>[] = useMemo(
    () => [
      {
        key: 'codigo',
        header: 'Código',
        render: r => (
          <Link
            to={`/reservas/${r.id}`}
            className="font-mono font-semibold text-primary hover:underline"
          >
            {r.codigo}
          </Link>
        ),
      },
      {
        key: 'titular',
        header: 'Titular / Hóspedes',
        render: r => (
          <div className="flex flex-col">
            <span className="font-medium text-foreground">
              {r.titular_nome}
            </span>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {r.titular_telefone && (
                <span>{mask_phone(r.titular_telefone)}</span>
              )}
              {r.parceiro_comercial && (
                <span className="flex items-center gap-1 text-primary font-medium">
                  <Handshake className="size-3" />
                  {r.parceiro_comercial.razao_social}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'suite',
        header: 'Suíte',
        render: r => (
          <span className="text-sm text-foreground">
            {r.quarto
              ? `${r.quarto.identificacao} - ${r.quarto.categoria_nome}`
              : '-'}
          </span>
        ),
      },
      {
        key: 'periodo',
        header: 'Período',
        render: r => (
          <span className="text-xs text-foreground">
            {formatarDataBR(r.check_in)} - {formatarDataBR(r.check_out)}
          </span>
        ),
      },
      {
        key: 'pessoas',
        header: 'Pessoas',
        render: r => (
          <span className="text-xs text-foreground">
            {r.quantidade_adultos} adulto(s)
            {r.quantidade_criancas > 0
              ? `, ${r.quantidade_criancas} criança(s)`
              : ''}
          </span>
        ),
      },
      {
        key: 'fnrh',
        header: 'Fichas FNRH',
        render: r => {
          const completa = r.fichas_preenchidas === r.total_hospedes
          return (
            <div className="flex flex-col gap-1 items-start">
              <Badge
                variant="outline"
                className={`text-xs ${
                  completa
                    ? 'bg-emerald-500/10 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-800'
                    : 'bg-amber-500/10 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-800'
                }`}
              >
                {r.fichas_preenchidas}/{r.total_hospedes}
              </Badge>
              {r.fnrh_enviada_em && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-0.5">
                  <CheckCircle2 className="size-2.5" />
                  Enviada pelo cliente
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: 'status',
        header: 'Status',
        render: r => <SituacaoCheckInBadge situacao={situacao_check_in(r)} />,
      },
      {
        key: 'acoes',
        header: '',
        render: r => (
          <CheckInDiaAcoes
            reserva={r}
            onCheckIn={r => realizarCheckIn({ id: r.id, codigo: r.codigo })}
            onImprimir={x => abrir_em_nova_aba(rota_impressao_fnrh(x.id))}
            onPreencher={x =>
              abrir_em_nova_aba(`/reservas/${x.id}?fnrh=pendente`)
            }
          />
        ),
      },
    ],
    [realizarCheckIn]
  )

  return (
    <ListPageLayout
      title="Check-in"
      searchBar={
        <SearchBar
          value={busca}
          onSearch={val => setParam('busca', val)}
          placeholder="Buscar por código ou nome do hóspede..."
        />
      }
      filters={
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" className="shrink-0 h-9">
              <Filter className="mr-2 h-4 w-4" />
              Filtros
              {activeFiltersCount > 0 && (
                <Badge
                  variant="secondary"
                  className="ml-1.5 h-5 px-1.5 text-[10px]"
                >
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 space-y-4 p-4" align="end">
            <div className="space-y-1.5">
              <Label htmlFor="filtro-situacao">Status</Label>
              <Select
                value={situacao ?? 'all'}
                onValueChange={v => setParam('situacao', v === 'all' ? '' : v)}
              >
                <SelectTrigger
                  id="filtro-situacao"
                  className="h-9 text-xs dark:hover:bg-neutral-700 dark:data-[state=open]:bg-neutral-700"
                >
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pendente">Pendente de check-in</SelectItem>
                  <SelectItem value="realizado">Em check-in</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filtro-fichas">Fichas</Label>
              <Select
                value={fichas_pendentes ? 'pendentes' : 'all'}
                onValueChange={v => setParam('fichas', v === 'all' ? '' : v)}
              >
                <SelectTrigger
                  id="filtro-fichas"
                  className="h-9 text-xs dark:hover:bg-neutral-700 dark:data-[state=open]:bg-neutral-700"
                >
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="pendentes">
                    Com fichas pendentes
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {activeFiltersCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-full text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setParams({ situacao: '', fichas: '' })}
              >
                Limpar filtros
                <X className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            )}
          </PopoverContent>
        </Popover>
      }
    >
      <AvisoLimite options={query_options} />
      <PagedDataTable
        columns={colunas}
        queryKey={query_options.queryKey}
        queryFn={query_options.queryFn}
        label="Resultados de check-in do dia"
        emptyMessage={
          tem_filtros
            ? 'Nenhuma reserva encontrada para os filtros.'
            : 'Nenhuma reserva com check-in previsto para hoje.'
        }
        isPending={isPending}
        pagina={pagina}
        limite={limite}
        onPageChange={setPagina}
        onLimitChange={l => setParam('limite', l)}
      />
    </ListPageLayout>
  )
}

export default CheckInPage
