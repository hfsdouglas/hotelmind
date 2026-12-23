import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { ArrowLeft, ReceiptText, Store } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { usePdvSelecao } from '@/hooks/use_pdv_selecao'
import type { PdvHospede, PdvMesa } from '@/types/pdv'

export function PdvSelecaoPage() {
  usePageTitle('PDV')
  const navigate = useNavigate()
  const { estacao: estacao_param, visao, setParam } = usePdvSelecao()
  const [busca_mesa, set_busca_mesa] = useState('')
  const [busca_hospede, set_busca_hospede] = useState('')
  const busca_hospede_debounced = useDebouncedValue(busca_hospede, 250)
  const [mesa, set_mesa] = useState<PdvMesa | null>(null)
  const [hospede, set_hospede] = useState<PdvHospede | null>(null)
  const abrir = useAbrirComanda()

  const estacoes = usePdvEstacoes()
  const estacao_id = estacao_param || estacoes.data?.[0]?.id
  const estacao = usePdvEstacao(estacao_id)
  const hospedes = usePdvHospedes(busca_hospede_debounced)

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
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/" aria-label="Voltar">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">PDV</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" className="h-9 gap-2" asChild>
            <Link to="/pdv/comandas">
              <ReceiptText className="size-4" aria-hidden="true" />
              Comandas
            </Link>
          </Button>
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
        </div>
      </div>

      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:content-stretch lg:overflow-hidden">
        <PdvSelecaoMesas
          estacao={estacao.data}
          carregando={estacoes.isPending || estacao.isPending}
          visao={visao}
          busca={busca_mesa}
          onVisaoChange={value => setParam({ visao: value })}
          onBuscaChange={set_busca_mesa}
          onSelectMesa={selecionar_mesa}
        />
        <PdvSelecaoHospedes
          hospedes={hospedes.data ?? []}
          carregando={hospedes.isFetching}
          busca={busca_hospede}
          selecionadoId={hospede?.id ?? null}
          onBuscaChange={set_busca_hospede}
          onSelect={set_hospede}
        />
      </div>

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
