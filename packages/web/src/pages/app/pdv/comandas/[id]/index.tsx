import { Button } from '@hotelmind/ui'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { DialogRemoverItem } from '@/components/pdv/dialog_remover_item'
import { ModalFinalizarComanda } from '@/components/pdv/modal_finalizar_comanda'
import { ModalHistoricoNfce } from '@/components/pdv/modal_historico_nfce'
import { ModalHospedesQuarto } from '@/components/pdv/modal_hospedes_quarto'
import { ModalItemAdicionais } from '@/components/pdv/modal_item_adicionais'
import { ModalObservacoesComanda } from '@/components/pdv/modal_observacoes_comanda'
import { PdvCardapioPainel } from '@/components/pdv/pdv_cardapio_painel'
import { PdvComandaBarraAcoes } from '@/components/pdv/pdv_comanda_barra_acoes'
import { PdvComandaCabecalho } from '@/components/pdv/pdv_comanda_cabecalho'
import { PdvComandaItens } from '@/components/pdv/pdv_comanda_itens'
import { PdvComandaSkeleton } from '@/components/pdv/pdv_comanda_skeleton'
import { PdvContaResumo } from '@/components/pdv/pdv_conta_resumo'
import { PdvExtratoPainel } from '@/components/pdv/pdv_extrato_painel'
import { PdvNfceErroCard } from '@/components/pdv/pdv_nfce_erro_card'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  pdv_error_message,
  useAdicionarItemComanda,
  useAtualizarComanda,
  useAtualizarItemComanda,
  useCancelarNfce,
  useFinalizarComanda,
  useImprimirComanda,
  usePdvComanda,
  useReenviarNfce,
  useRemoverItemComanda,
} from '@/hooks/use_pdv_comanda'
import type {
  PdvComandaItem,
  PdvItemCardapio,
  PdvTipoImpressao,
} from '@/types/pdv'

type Painel = 'conta' | PdvTipoImpressao

type Dialogo =
  | { tipo: 'observacoes' }
  | { tipo: 'hospedes' }
  | { tipo: 'finalizar' }
  | { tipo: 'historico' }
  | { tipo: 'item'; item: PdvComandaItem }
  | { tipo: 'remover'; item: PdvComandaItem }

const MENSAGEM_IMPRESSAO: Record<PdvTipoImpressao, string> = {
  extrato: 'Extrato enviado para impressão.',
  cozinha: 'Via da cozinha enviada para impressão.',
  nfce: 'NFC-e enviada para impressão.',
}

export function PdvComandaPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: comanda, isPending, error } = usePdvComanda(id)
  usePageTitle(comanda ? `Comanda ${comanda.numero}` : 'Comanda')
  const [painel, set_painel] = useState<Painel>('conta')
  const [dialogo, set_dialogo] = useState<Dialogo | null>(null)

  const adicionar = useAdicionarItemComanda()
  const atualizar_item = useAtualizarItemComanda()
  const remover = useRemoverItemComanda()
  const atualizar = useAtualizarComanda()
  const finalizar = useFinalizarComanda()
  const reenviar = useReenviarNfce()
  const cancelar_nfce = useCancelarNfce()
  const imprimir = useImprimirComanda()

  if (isPending)
    return (
      <div className="-m-6 flex min-h-0 flex-1 bg-secondary dark:bg-background p-4">
        <PdvComandaSkeleton />
      </div>
    )

  if (error || !comanda) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          {pdv_error_message(error, 'Comanda não encontrada.')}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate('/pdv')}
        >
          Voltar para seleção
        </Button>
      </div>
    )
  }

  const comanda_id = comanda.id
  const aberta = comanda.status === 'aberta'
  const falha = (fallback: string) => (e: unknown) =>
    toast.error(pdv_error_message(e, fallback))
  const fechar = () => set_dialogo(null)

  function adicionar_item(item: PdvItemCardapio) {
    adicionar.mutate(
      { comanda_id, item_id: item.id },
      {
        onSuccess: () => toast.success(`${item.nome} adicionado à comanda.`),
        onError: falha('Erro ao adicionar item.'),
      }
    )
  }

  function alterar_quantidade(item: PdvComandaItem, quantidade: number) {
    atualizar_item.mutate(
      { comanda_id, comanda_item_id: item.id, quantidade },
      {
        onSuccess: () => toast.success('Quantidade atualizada.'),
        onError: falha('Erro ao atualizar a quantidade.'),
      }
    )
  }

  function salvar_item(
    item: PdvComandaItem,
    adicional_ids: string[],
    observacao: string
  ) {
    atualizar_item.mutate(
      {
        comanda_id,
        comanda_item_id: item.id,
        adicional_ids,
        observacao,
      },
      {
        onSuccess: () => {
          toast.success('Item atualizado.')
          fechar()
        },
        onError: falha('Erro ao atualizar o item.'),
      }
    )
  }

  function remover_item(item: PdvComandaItem) {
    remover.mutate(
      { comanda_id, comanda_item_id: item.id },
      {
        onSuccess: () => {
          toast.success('Item removido.')
          fechar()
        },
        onError: falha('Erro ao remover o item.'),
      }
    )
  }

  function salvar_observacoes(observacoes: string) {
    atualizar.mutate(
      { comanda_id, observacoes },
      {
        onSuccess: () => {
          toast.success('Observações salvas.')
          fechar()
        },
        onError: falha('Erro ao salvar as observações.'),
      }
    )
  }

  function trocar_operador(operador_id: string) {
    atualizar.mutate(
      { comanda_id, operador_id },
      {
        onSuccess: () => toast.success('Usuário da comanda atualizado.'),
        onError: falha('Erro ao atualizar o usuário.'),
      }
    )
  }

  function finalizar_comanda(emitir_nfce: boolean) {
    finalizar.mutate(
      { comanda_id, emitir_nfce },
      {
        onSuccess: atualizada => {
          fechar()
          if (!emitir_nfce) {
            toast.success('Comanda finalizada.')
          } else if (atualizada.nfce.status === 'autorizada') {
            toast.success('Comanda finalizada · NFC-e autorizada')
          } else {
            toast.error('Rejeição na NFC-e · Verifique o histórico')
          }
        },
        onError: falha('Erro ao finalizar a comanda.'),
      }
    )
  }

  function reenviar_nfce() {
    reenviar.mutate(comanda_id, {
      onSuccess: atualizada => {
        if (atualizada.nfce.status === 'autorizada')
          toast.success('NFC-e autorizada.')
        else toast.error('Rejeição na NFC-e · Verifique o histórico')
      },
      onError: falha('Erro ao reenviar a NFC-e.'),
    })
  }

  function cancelar_nota() {
    cancelar_nfce.mutate(comanda_id, {
      onSuccess: () => toast.success('NFC-e cancelada.'),
      onError: falha('Erro ao cancelar a NFC-e.'),
    })
  }

  function imprimir_painel(tipo: PdvTipoImpressao) {
    imprimir.mutate(
      { comanda_id, tipo },
      {
        onSuccess: () => toast.success(MENSAGEM_IMPRESSAO[tipo]),
        onError: falha('Erro ao imprimir.'),
      }
    )
  }

  return (
    <div className="-m-6 flex min-h-0 flex-1 flex-col bg-secondary dark:bg-background">
      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <PdvCardapioPainel
          estacao_id={comanda.estacao_id}
          desabilitado={!aberta || adicionar.isPending}
          onAdd={adicionar_item}
        />

        <main className="flex min-w-0 flex-1 flex-col gap-4">
          <PdvComandaCabecalho
            comanda={comanda}
            onOperadorChange={trocar_operador}
            onVerHospedes={() => set_dialogo({ tipo: 'hospedes' })}
          />
          {comanda.nfce.status === 'rejeitada' && (
            <PdvNfceErroCard
              reenviando={reenviar.isPending}
              onVerHistorico={() => set_dialogo({ tipo: 'historico' })}
              onReenviar={reenviar_nfce}
            />
          )}
          <PdvComandaItens
            itens={comanda.itens}
            somente_leitura={!aberta}
            atualizando={adicionar.isPending || atualizar_item.isPending}
            onQuantidade={alterar_quantidade}
            onEditar={item => set_dialogo({ tipo: 'item', item })}
            onRemover={item => set_dialogo({ tipo: 'remover', item })}
          />
        </main>

        <aside
          aria-label="Conta e extrato"
          className="flex w-[320px] min-[1360px]:w-[360px] shrink-0 flex-col overflow-hidden rounded-md border border-border/70 bg-card"
        >
          {painel === 'conta' ? (
            <PdvContaResumo comanda={comanda} />
          ) : (
            <PdvExtratoPainel
              comanda={comanda}
              tipo={painel}
              imprimindo={imprimir.isPending}
              onImprimir={() => imprimir_painel(painel)}
              onFechar={() => set_painel('conta')}
            />
          )}
        </aside>
      </div>

      <PdvComandaBarraAcoes
        comanda={comanda}
        onVoltar={() => navigate('/pdv')}
        onObservacoes={() => set_dialogo({ tipo: 'observacoes' })}
        onImpressao={set_painel}
        onFinalizar={() => set_dialogo({ tipo: 'finalizar' })}
        onHistoricoNfce={() => set_dialogo({ tipo: 'historico' })}
      />

      {dialogo?.tipo === 'observacoes' && (
        <ModalObservacoesComanda
          observacoes={comanda.observacoes}
          somente_leitura={!aberta}
          isPending={atualizar.isPending}
          onSave={salvar_observacoes}
          onClose={fechar}
        />
      )}
      {dialogo?.tipo === 'hospedes' && comanda.hospede && (
        <ModalHospedesQuarto hospede={comanda.hospede} onClose={fechar} />
      )}
      {dialogo?.tipo === 'item' && (
        <ModalItemAdicionais
          item={dialogo.item}
          isPending={atualizar_item.isPending}
          onSave={(adicional_ids, observacao) =>
            salvar_item(dialogo.item, adicional_ids, observacao)
          }
          onClose={fechar}
        />
      )}
      {dialogo?.tipo === 'remover' && (
        <DialogRemoverItem
          nome={dialogo.item.nome}
          isPending={remover.isPending}
          onConfirm={() => remover_item(dialogo.item)}
          onClose={fechar}
        />
      )}
      {dialogo?.tipo === 'finalizar' && (
        <ModalFinalizarComanda
          comanda={comanda}
          isPending={finalizar.isPending}
          onConfirm={finalizar_comanda}
          onClose={fechar}
        />
      )}
      {dialogo?.tipo === 'historico' && (
        <ModalHistoricoNfce
          comanda={comanda}
          isPending={reenviar.isPending || cancelar_nfce.isPending}
          onResend={reenviar_nfce}
          onCancelNfce={cancelar_nota}
          onClose={fechar}
        />
      )}
    </div>
  )
}
