import type { ProdutoCustoParcela } from '@hotelmind/contracts'
import { Input } from '@hotelmind/ui'
import type { ReactNode } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { format_cents_to_currency } from '@/hooks/use_currency_mask'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { useCustoProduto } from '@/hooks/use_produtos'
import type { ProdutoFormData } from '@/schemas/produtos/produto_schema'
import { Campo, CampoMoeda, Secao } from './produto_campos'

function reais(valor = 0): string {
  return format_cents_to_currency(valor * 100)
}

/** Conta de cada imposto, como o back-end devolveu. */
function Parcelas({
  parcelas = [],
  compra,
  total,
  vazio,
}: {
  parcelas?: ProdutoCustoParcela[]
  compra: number
  total?: number
  vazio: string
}) {
  if (parcelas.length === 0) return vazio

  return (
    <>
      {parcelas.map(({ imposto, aliquota, valor }) => (
        <span key={imposto} className="block">
          {imposto}: {reais(compra)} × {aliquota.toLocaleString('pt-BR')}% ={' '}
          {reais(valor)}
        </span>
      ))}
      <span className="block">Total: {reais(total)}</span>
    </>
  )
}

function Calculado({
  id,
  rotulo,
  valor,
  ajuda,
}: {
  id: string
  rotulo: string
  valor: number
  ajuda?: ReactNode
}) {
  return (
    <Campo id={id} rotulo={rotulo} ajuda={ajuda}>
      <Input
        id={id}
        readOnly
        disabled
        value={format_cents_to_currency(valor * 100)}
      />
    </Campo>
  )
}

export function SecaoCustos() {
  const { control, getValues } = useFormContext<ProdutoFormData>()
  // observa o formulário inteiro: o cálculo depende também dos impostos
  useWatch({ control })
  const valores = getValues()
  const dados = {
    custo: valores.custo,
    frete: valores.frete,
    seguro: valores.seguro,
    outras_despesas: valores.outras_despesas,
    desconto: valores.desconto,
    impostos_compra: valores.impostos_compra,
  }
  // o texto é estável entre renderizações, então o debounce não reinicia
  const dados_debounced = useDebouncedValue(JSON.stringify(dados), 300)
  const { data: calculado } = useCustoProduto(JSON.parse(dados_debounced))

  return (
    <Secao titulo="Custos">
      <CampoMoeda nome="custo" rotulo="Valor de compra *" />
      <CampoMoeda nome="frete" rotulo="Frete" />
      <CampoMoeda nome="seguro" rotulo="Seguro" />
      <CampoMoeda nome="outras_despesas" rotulo="Outras despesas" />
      <CampoMoeda nome="desconto" rotulo="Desconto" />
      <Calculado
        id="impostos_somados"
        rotulo="Impostos no custo"
        valor={calculado?.impostos_somados ?? 0}
        ajuda={
          <Parcelas
            parcelas={calculado?.detalhe_impostos}
            compra={valores.custo}
            total={calculado?.impostos_somados}
            vazio="Nenhum imposto somado ao custo: preencha as alíquotas em Impostos - Compra."
          />
        }
      />
      <Calculado
        id="creditos"
        rotulo="Créditos"
        valor={calculado?.creditos ?? 0}
        ajuda={
          <Parcelas
            parcelas={calculado?.detalhe_creditos}
            compra={valores.custo}
            total={calculado?.creditos}
            vazio="Nenhum crédito: marque quais impostos geram crédito em Impostos - Compra."
          />
        }
      />
      <Calculado
        id="custo_final"
        rotulo="Custo final"
        ajuda={
          <>
            Compra + frete + seguro + outras − desconto + impostos − créditos
            <br />
            {reais(valores.custo)} + {reais(valores.frete)} +{' '}
            {reais(valores.seguro)} + {reais(valores.outras_despesas)} −{' '}
            {reais(valores.desconto)} + {reais(calculado?.impostos_somados)} −{' '}
            {reais(calculado?.creditos)} = {reais(calculado?.custo_final)}
          </>
        }
        valor={calculado?.custo_final ?? 0}
      />
    </Secao>
  )
}
