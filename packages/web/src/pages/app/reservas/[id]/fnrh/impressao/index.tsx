import { Button } from '@hotelmind/ui'
import { Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { FichaFnrhImpressao } from '@/components/reservas/ficha_fnrh_impressao'
import { useCarregamentoImagem } from '@/hooks/use_carregamento_imagem'
import { usePageTitle } from '@/hooks/use_document_title'
import { useFichasFnrhImpressao } from '@/hooks/use_fichas_fnrh_impressao'
import { useImpressaoAutomatica } from '@/hooks/use_impressao_automatica'
import { resolver_marca_hotel } from '@/lib/fnrh_impressao'

const ESTILO_PAGINA_A4 = '@page { size: A4 portrait; margin: 12mm; }'
const MENSAGEM_CARREGANDO = 'Carregando fichas FNRH...'
const MENSAGEM_NAO_ENCONTRADA = 'Reserva não encontrada'
const MENSAGEM_SEM_FICHAS = 'Nenhuma ficha FNRH cadastrada para esta reserva'
const MENSAGEM_ERRO = 'Não foi possível carregar as fichas FNRH'

function imprimir() {
  window.print()
}

function Alerta({ children }: { children: string }) {
  return (
    <p role="alert" className="p-6 text-center text-sm">
      {children}
    </p>
  )
}

export function FichasFnrhImpressaoPage() {
  const { id = '' } = useParams()
  const estado = useFichasFnrhImpressao(id)
  const pronta = estado.tipo === 'pronta'
  const imagem = useCarregamentoImagem(pronta ? estado.logo_src : null)

  useImpressaoAutomatica({
    pronto: pronta && imagem !== 'carregando',
    imprimir,
  })
  usePageTitle(
    pronta ? `Fichas FNRH - Reserva ${estado.reserva_codigo}` : undefined
  )

  switch (estado.tipo) {
    case 'carregando':
      return (
        <p role="status" className="p-6 text-center text-sm">
          {MENSAGEM_CARREGANDO}
        </p>
      )
    case 'nao_encontrada':
      return <Alerta>{MENSAGEM_NAO_ENCONTRADA}</Alerta>
    case 'sem_fichas':
      return <Alerta>{MENSAGEM_SEM_FICHAS}</Alerta>
    case 'erro':
      return <Alerta>{MENSAGEM_ERRO}</Alerta>
  }

  const marca = resolver_marca_hotel({
    logo_src: estado.logo_src,
    nome_hotel: estado.nome_hotel,
    estado_imagem: imagem,
  })

  return (
    <div className="py-6 print:py-0">
      <style>{ESTILO_PAGINA_A4}</style>
      <div className="mx-auto mb-4 flex w-[210mm] justify-end print:hidden">
        <Button type="button" className="print:hidden" onClick={imprimir}>
          <Printer aria-hidden="true" />
          Imprimir
        </Button>
      </div>
      {estado.fichas.map(ficha => (
        <FichaFnrhImpressao key={ficha.chave} ficha={ficha} marca={marca} />
      ))}
    </div>
  )
}

export default FichasFnrhImpressaoPage
