import {
  cn,
  Input,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
  Thumbnail,
} from '@hotelmind/ui'
import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Utensils,
} from 'lucide-react'
import { useState } from 'react'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { usePdvCardapio } from '@/hooks/use_pdv_cardapio'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvItemCardapio } from '@/types/pdv'

const TODAS = 'todas'
const CATEGORIAS = ['Pratos', 'Bebidas', 'Sobremesas']

const CHIP =
  'h-7 rounded-md border border-transparent bg-muted/60 px-2 py-0 text-xs font-medium text-muted-foreground shadow-none transition-colors hover:bg-accent hover:text-foreground aria-selected:border-primary/30 aria-selected:bg-primary/10 aria-selected:text-primary-text aria-selected:shadow-none aria-selected:hover:bg-primary/15 aria-selected:hover:text-primary-text'

interface PdvCardapioPainelProps {
  estacao_id: string
  aberto: boolean
  onAlternar: () => void
  desabilitado: boolean
  onAdd: (item: PdvItemCardapio) => void
}

export function PdvCardapioPainel({
  estacao_id,
  aberto,
  onAlternar,
  desabilitado,
  onAdd,
}: PdvCardapioPainelProps) {
  const [busca, set_busca] = useState('')
  const [categoria, set_categoria] = useState(TODAS)
  const debounced = useDebouncedValue(busca, 250)
  const { data: itens, isPending } = usePdvCardapio(
    estacao_id,
    debounced,
    categoria === TODAS ? undefined : categoria
  )

  return (
    <aside
      aria-label="Cardápio da estação"
      className={cn(
        'relative flex shrink-0 flex-col overflow-hidden rounded-md border border-border/70 bg-card transition-[width] duration-300 ease-in-out motion-reduce:transition-none',
        aberto ? 'w-[320px] min-[1360px]:w-[360px]' : 'w-12'
      )}
    >
      <button
        type="button"
        onClick={onAlternar}
        aria-label="Abrir cardápio"
        aria-expanded={false}
        title="Abrir cardápio"
        className={cn(
          'absolute inset-0 z-10 flex items-center justify-center text-muted-foreground transition-[opacity,visibility,background-color] duration-300 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none',
          aberto && 'invisible opacity-0'
        )}
      >
        <PanelLeftOpen className="absolute top-3 size-4" aria-hidden="true" />
        <span className="rotate-180 text-headline-md text-foreground [writing-mode:vertical-rl]">
          Cardápio
        </span>
      </button>

      {/* largura fixa: o conteúdo é recortado, não espremido, na animação */}
      <div
        className={cn(
          'flex min-h-0 w-[318px] flex-1 flex-col transition-[opacity,visibility] duration-300 motion-reduce:transition-none min-[1360px]:w-[358px]',
          !aberto && 'invisible opacity-0'
        )}
      >
        <div className="flex flex-col gap-2.5 border-b border-border/70 p-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-headline-md">Cardápio</h2>
            <button
              type="button"
              onClick={onAlternar}
              aria-label="Fechar cardápio"
              aria-expanded
              title="Fechar cardápio"
              className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PanelLeftClose className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Buscar item no cardápio"
              className="h-8 pl-8 pr-3 text-xs"
              placeholder="Buscar item ou código..."
              value={busca}
              onChange={event => set_busca(event.target.value)}
            />
          </div>
          <Tabs
            value={categoria}
            onValueChange={set_categoria}
            className="gap-0"
          >
            <TabsList
              aria-label="Categorias do cardápio"
              className="scrollbar-none h-auto flex-nowrap gap-1 rounded-none border-0 bg-transparent p-0"
            >
              {[TODAS, ...CATEGORIAS].map(valor => (
                <TabsTrigger key={valor} value={valor} className={CHIP}>
                  {valor === TODAS ? 'Todos' : valor}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div
          className="scrollbar-none flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-2.5"
          aria-busy={isPending}
        >
          {isPending &&
            Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          {itens?.length === 0 && (
            <p className="p-4 text-center text-body-sm text-muted-foreground">
              Nenhum item encontrado.
            </p>
          )}
          {itens?.map(item => (
            <button
              key={item.id}
              type="button"
              disabled={desabilitado}
              onClick={() => onAdd(item)}
              className="flex w-full items-center gap-2.5 rounded-md border border-border/70 bg-surface-tile px-2 py-1.5 text-left transition-colors duration-150 hover:bg-table-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            >
              <Thumbnail
                src={item.imagem_url}
                alt={item.nome}
                className="size-8 rounded-md"
                fallback={<Utensils className="size-3.5" />}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label-lg">
                  {item.nome}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  <span className="tabular-nums text-foreground/80">
                    {formatar_brl(item.preco)}
                  </span>{' '}
                  · {item.categoria} · Cód. {item.codigo}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary-text"
              >
                <Plus className="size-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
