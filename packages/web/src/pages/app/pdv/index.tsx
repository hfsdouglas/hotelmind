import {
  SegmentedButton,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { BedDouble, Box, LayoutGrid, Store, Utensils } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ModalAbrirComandaHospede } from '@/components/pdv/modal_abrir_comanda_hospede'
import { ModalAbrirComandaMesa } from '@/components/pdv/modal_abrir_comanda_mesa'
import { PdvSelecaoHospedes } from '@/components/pdv/pdv_selecao_hospedes'
import { PdvSelecaoMesas } from '@/components/pdv/pdv_selecao_mesas'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { usePageTitle } from '@/hooks/use_document_title'
import { pdv_error_message, useAbrirComanda } from '@/hooks/use_pdv_comanda'
import { usePdvEstacao, usePdvEstacoes } from '@/hooks/use_pdv_estacoes'
import { usePdvHospedes } from '@/hooks/use_pdv_hospedes'
import { type PdvVisaoMapa, usePdvSelecao } from '@/hooks/use_pdv_selecao'
import type { PdvHospede, PdvMesa, PdvModoLancamento } from '@/types/pdv'

export function PdvSelecaoPage() {
  usePageTitle('PDV')
  const navigate = useNavigate()
  const { estacao: estacao_param, modo, visao, setParam } = usePdvSelecao()
  const [busca, set_busca] = useState('')
  const busca_debounced = useDebouncedValue(busca, 250)
  const [mesa, set_mesa] = useState<PdvMesa | null>(null)
  const [hospede, set_hospede] = useState<PdvHospede | null>(null)
  const abrir = useAbrirComanda()

  const estacoes = usePdvEstacoes()
  const estacao_id = estacao_param || estacoes.data?.[0]?.id
  const estacao = usePdvEstacao(estacao_id)
  const hospedes = usePdvHospedes(modo === 'quarto' ? busca_debounced : '')

  function trocar_modo(novo: PdvModoLancamento) {
    set_busca('')
    setParam({ modo: novo })
  }

  function selecionar_mesa(selecionada: PdvMesa) {
    if (selecionada.status === 'ocupada' && selecionada.comanda_id) {
      navigate(`/pdv/comandas/${selecionada.comanda_id}`)
      return
    }
    set_mesa(selecionada)
  }

  function abrir_comanda(
    mesa_identificacao: string | null,
    hospede_id: string | null
  ) {
    if (!estacao_id) return
    abrir.mutate(
      { estacao_id, mesa_identificacao, hospede_id },
      {
        onSuccess: comanda => {
          toast.success(`Comanda ${comanda.numero} aberta.`)
          navigate(`/pdv/comandas/${comanda.id}`)
        },
        onError: error =>
          toast.error(pdv_error_message(error, 'Erro ao abrir comanda.')),
      }
    )
  }

  return (
    <div className="-m-6 flex min-h-0 flex-1 flex-col bg-secondary dark:bg-background">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2 xl:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-[240px]">
            <Store
              className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Select
              value={estacao_id ?? ''}
              onValueChange={value => setParam({ estacao: value })}
            >
              <SelectTrigger
                aria-label="Selecionar estação ativa"
                className="h-9 pl-9 pr-8 text-label-lg"
              >
                <SelectValue placeholder="Estação" />
              </SelectTrigger>
              <SelectContent>
                {estacoes.data?.map(item => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.descricao}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SegmentedButton<PdvModoLancamento>
            aria-label="Modo de lançamento"
            size="sm"
            variant="primary"
            className="w-auto border border-border"
            value={modo}
            onValueChange={trocar_modo}
            options={[
              {
                value: 'mesa',
                label: 'Mesa',
                icon: <Utensils className="size-4" />,
              },
              {
                value: 'quarto',
                label: 'Quarto / Hóspede',
                icon: <BedDouble className="size-4" />,
              },
            ]}
          />
        </div>
        {modo === 'mesa' && (
          <SegmentedButton<PdvVisaoMapa>
            aria-label="Visualização do mapa"
            size="sm"
            variant="primary"
            className="w-auto border border-border"
            value={visao}
            onValueChange={value => setParam({ visao: value })}
            options={[
              {
                value: '2d',
                label: '2D',
                icon: <LayoutGrid className="size-4" />,
              },
              { value: '3d', label: '3D', icon: <Box className="size-4" /> },
            ]}
          />
        )}
      </div>

      {modo === 'mesa' ? (
        <PdvSelecaoMesas
          estacao={estacao.data}
          carregando={estacoes.isPending || estacao.isPending}
          visao={visao}
          busca={busca}
          onBuscaChange={set_busca}
          onSelectMesa={selecionar_mesa}
        />
      ) : (
        <PdvSelecaoHospedes
          hospedes={hospedes.data ?? []}
          carregando={hospedes.isFetching}
          busca={busca}
          selecionadoId={hospede?.id ?? null}
          onBuscaChange={set_busca}
          onSelect={set_hospede}
        />
      )}

      {mesa && estacao.data && (
        <ModalAbrirComandaMesa
          mesa={mesa.identificacao}
          estacao={estacao.data.descricao}
          salao={estacao.data.mapa_descricao}
          isPending={abrir.isPending}
          onClose={() => set_mesa(null)}
          onConfirm={hospede_id =>
            abrir_comanda(mesa.identificacao, hospede_id)
          }
        />
      )}
      {hospede && (
        <ModalAbrirComandaHospede
          hospede={hospede}
          mesas={estacao.data?.mesas ?? []}
          isPending={abrir.isPending}
          onClose={() => set_hospede(null)}
          onConfirm={mesa_identificacao =>
            abrir_comanda(mesa_identificacao, hospede.id)
          }
        />
      )}
    </div>
  )
}
