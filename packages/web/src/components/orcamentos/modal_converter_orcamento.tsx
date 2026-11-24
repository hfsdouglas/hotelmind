import type { Orcamento } from '@hotelmind/contracts'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@hotelmind/ui'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useConverterOrcamento } from '@/hooks/use_converter_orcamento'
import { mask_phone } from '@/hooks/use_phone_mask'
import { useQuartosDisponiveisOrcamento } from '@/hooks/use_quartos_disponiveis_orcamento'

const HTTP_CONFLICT = 409
const MS_POR_DIA = 86_400_000
const MSG_FALHA_CONVERSAO = 'Não foi possível converter o orçamento.'

interface ErroConversao {
  status: number | undefined
  message: string
  tem_alternativas: boolean
}

function ler_erro_conversao(error: unknown): ErroConversao {
  if (!isAxiosError(error)) {
    return {
      status: undefined,
      message: MSG_FALHA_CONVERSAO,
      tem_alternativas: false,
    }
  }
  const data = error.response?.data as
    | { message?: string; alternativas?: unknown[] }
    | undefined
  return {
    status: error.response?.status,
    message: data?.message ?? MSG_FALHA_CONVERSAO,
    tem_alternativas: Array.isArray(data?.alternativas),
  }
}

function formatar_data(data_iso: string) {
  const [ano, mes, dia] = data_iso.split('T')[0].split('-')
  return `${dia}/${mes}/${ano}`
}

function formatar_moeda(valor: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(valor) || 0)
}

function contar_noites(check_in: string, check_out: string) {
  return Math.round((Date.parse(check_out) - Date.parse(check_in)) / MS_POR_DIA)
}

function descrever_hospedes(orcamento: Orcamento) {
  const partes = [
    `${orcamento.quantidade_adultos} ${orcamento.quantidade_adultos === 1 ? 'adulto' : 'adultos'}`,
  ]
  if (orcamento.quantidade_criancas > 0) {
    partes.push(
      `${orcamento.quantidade_criancas} ${orcamento.quantidade_criancas === 1 ? 'criança' : 'crianças'}`
    )
  }
  if (orcamento.quantidade_pets > 0) {
    partes.push(
      `${orcamento.quantidade_pets} ${orcamento.quantidade_pets === 1 ? 'pet' : 'pets'}`
    )
  }
  return partes.join(' • ')
}

function ResumoLinha({
  rotulo,
  children,
}: {
  rotulo: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{rotulo}</span>
      <div className="text-right font-medium">{children}</div>
    </div>
  )
}

interface ModalConverterOrcamentoProps {
  orcamento: Orcamento | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModalConverterOrcamento({
  orcamento,
  open,
  onOpenChange,
}: ModalConverterOrcamentoProps) {
  const queryClient = useQueryClient()
  const [quarto_id, setQuartoId] = useState('')
  const quartos = useQuartosDisponiveisOrcamento(open ? orcamento : null)
  const converter = useConverterOrcamento()

  const orcamento_id = orcamento?.id
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset selection whenever the modal opens or the quote changes
  useEffect(() => {
    setQuartoId('')
  }, [open, orcamento_id])

  if (!orcamento) return null

  const lista_quartos = quartos.data ?? []
  const sem_quartos =
    quartos.isSuccess && lista_quartos.length === 0 && !quartos.isFetching

  function tratar_erro(error: unknown) {
    const erro = ler_erro_conversao(error)
    toast.error(erro.message)
    if (erro.status === HTTP_CONFLICT && erro.tem_alternativas) {
      setQuartoId('')
      quartos.refetch()
      return
    }
    if (erro.status === HTTP_CONFLICT) {
      queryClient.invalidateQueries({ queryKey: ['orcamentos'] })
      onOpenChange(false)
    }
  }

  function confirmar() {
    if (!orcamento || !quarto_id) return
    converter.mutate(
      { id: orcamento.id, quarto_id },
      {
        onSuccess: reserva => {
          toast.success(
            `Reserva ${reserva.codigo} criada a partir do orçamento.`
          )
          onOpenChange(false)
        },
        onError: tratar_erro,
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Converter orçamento em reserva</DialogTitle>
          <DialogDescription>
            Escolha a suíte livre da categoria orçada. O valor do orçamento é
            mantido.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
          <ResumoLinha rotulo="Lead">
            <span>{orcamento.lead?.nome ?? 'Sem nome'}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Telefone">
            <span>{mask_phone(orcamento.lead?.telefone ?? '')}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="E-mail">
            <span>{orcamento.lead?.email ?? ''}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Check-in">
            <span>{formatar_data(orcamento.check_in)}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Check-out">
            <span>{formatar_data(orcamento.check_out)}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Período">
            <span>
              {contar_noites(orcamento.check_in, orcamento.check_out)} noites
            </span>
          </ResumoLinha>
          <ResumoLinha rotulo="Hóspedes">
            <span>{descrever_hospedes(orcamento)}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Regime">
            <span>{orcamento.regime_alimentacao?.titulo ?? ''}</span>
          </ResumoLinha>
          <ResumoLinha rotulo="Categoria">
            <span>{orcamento.categoria_quarto?.nome ?? ''}</span>
          </ResumoLinha>
          {orcamento.parceiro && (
            <ResumoLinha rotulo="Parceiro">
              <span>{orcamento.parceiro.razao_social}</span>
            </ResumoLinha>
          )}
          <ResumoLinha rotulo="Total orçado">
            <span className="text-primary">
              {formatar_moeda(orcamento.valor_total)}
            </span>
          </ResumoLinha>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="converter-quarto">Suíte</Label>
          {quartos.isLoading && (
            <div role="status" aria-label="Carregando suítes">
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {quartos.isError && (
            <p className="text-sm text-destructive">
              Não foi possível carregar as suítes disponíveis.
            </p>
          )}
          {sem_quartos && (
            <p className="text-sm text-muted-foreground">
              Nenhuma suíte disponível desta categoria para o período.
            </p>
          )}
          {lista_quartos.length > 0 && (
            <Select value={quarto_id} onValueChange={setQuartoId}>
              <SelectTrigger id="converter-quarto">
                <SelectValue placeholder="Selecione a suíte" />
              </SelectTrigger>
              <SelectContent>
                {lista_quartos.map(quarto => (
                  <SelectItem key={quarto.quarto_id} value={quarto.quarto_id}>
                    {`${quarto.identificacao} (${quarto.limite_hospedes} hóspedes)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={confirmar}
            disabled={!quarto_id || converter.isPending}
          >
            Confirmar conversão
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
