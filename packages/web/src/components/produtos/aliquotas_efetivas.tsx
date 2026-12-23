import { Input } from '@hotelmind/ui'
import { useFormContext, useWatch } from 'react-hook-form'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { useAliquotasEfetivas } from '@/hooks/use_produtos'
import type { ProdutoFormData } from '@/schemas/produtos/produto_schema'
import { Campo } from './produto_campos'

const CAMPOS = [
  {
    chave: 'ibs_uf',
    reducao: 'reducao_ibs',
    rotulo: 'Efetiva IBS estadual (%)',
  },
  {
    chave: 'ibs_mun',
    reducao: 'reducao_ibs',
    rotulo: 'Efetiva IBS municipal (%)',
  },
  { chave: 'cbs', reducao: 'reducao_cbs', rotulo: 'Efetiva CBS (%)' },
] as const

function percentual(valor: number): string {
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`
}

/** Alíquotas devolvidas pelo back-end; o usuário não edita. */
export function AliquotasEfetivas() {
  const { control, getValues } = useFormContext<ProdutoFormData>()
  useWatch({ control, name: 'impostos_venda' })
  const venda = getValues('impostos_venda')
  const dados = {
    ibs_uf: venda.ibs_uf,
    ibs_mun: venda.ibs_mun,
    reducao_ibs: venda.reducao_ibs,
    cbs: venda.cbs,
    reducao_cbs: venda.reducao_cbs,
  }
  // o texto é estável entre renderizações, então o debounce não reinicia
  const dados_debounced = useDebouncedValue(JSON.stringify(dados), 300)
  const { data } = useAliquotasEfetivas(JSON.parse(dados_debounced))

  return CAMPOS.map(({ chave, reducao, rotulo }) => {
    const efetiva = data?.[chave] ?? 0

    return (
      <Campo
        key={chave}
        id={`efetiva_${chave}`}
        rotulo={rotulo}
        ajuda={
          <>
            Alíquota × (1 − redução)
            <br />
            {percentual(venda[chave])} × (1 − {percentual(venda[reducao])}) ={' '}
            {percentual(efetiva)}
            <br />O diferimento não altera a alíquota.
          </>
        }
      >
        <Input
          id={`efetiva_${chave}`}
          readOnly
          disabled
          value={efetiva.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
        />
      </Campo>
    )
  })
}
