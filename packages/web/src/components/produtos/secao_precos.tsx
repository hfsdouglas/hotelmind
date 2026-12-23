import { Input } from '@hotelmind/ui'
import { useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { format_cents_to_currency } from '@/hooks/use_currency_mask'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { usePrecoProduto } from '@/hooks/use_produtos'
import type { ProdutoFormData } from '@/schemas/produtos/produto_schema'
import { Campo, CampoAliquota, CampoMoeda, Secao } from './produto_campos'

function Calculado({
  id,
  rotulo,
  valor,
}: {
  id: string
  rotulo: string
  valor: string
}) {
  return (
    <Campo id={id} rotulo={rotulo}>
      <Input id={id} readOnly disabled value={valor} />
    </Campo>
  )
}

export function SecaoPrecos() {
  const { control, getValues, setValue } = useFormContext<ProdutoFormData>()
  // observa o formulário inteiro: o preço depende do custo e dos impostos
  useWatch({ control })
  const valores = getValues()
  const dados = {
    custo: valores.custo,
    frete: valores.frete,
    seguro: valores.seguro,
    outras_despesas: valores.outras_despesas,
    desconto: valores.desconto,
    impostos_compra: valores.impostos_compra,
    // só o valor que manda entra na consulta; o outro é a resposta
    markup: valores.base_preco === 'markup' ? valores.markup : 0,
    preco_venda: valores.base_preco === 'preco_venda' ? valores.preco_venda : 0,
    base_preco: valores.base_preco,
  }
  // o texto é estável entre renderizações, então o debounce não reinicia
  const dados_debounced = useDebouncedValue(JSON.stringify(dados), 300)
  const { data, isPlaceholderData } = usePrecoProduto(
    JSON.parse(dados_debounced)
  )
  const { base_preco } = valores

  // preenche o campo que não está sendo digitado
  useEffect(() => {
    if (!data || isPlaceholderData) return
    if (base_preco === 'markup') {
      setValue('preco_venda', data.preco_venda)
    } else {
      setValue('markup', data.markup)
    }
  }, [data, isPlaceholderData, base_preco, setValue])
  const margem = (data?.margem ?? 0).toLocaleString('pt-BR')

  return (
    <Secao titulo="Preços">
      <CampoAliquota
        nome="markup"
        rotulo="Markup"
        minimo={-100}
        maximo={1_000_000}
        onDigitar={() => setValue('base_preco', 'markup')}
      />
      <CampoMoeda
        nome="preco_venda"
        rotulo="Preço de venda"
        onDigitar={() => setValue('base_preco', 'preco_venda')}
      />
      <Calculado
        id="lucro_bruto"
        rotulo="Lucro bruto"
        valor={format_cents_to_currency((data?.lucro_bruto ?? 0) * 100)}
      />
      <Calculado id="margem" rotulo="Margem (%)" valor={margem} />
    </Secao>
  )
}
