import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { Controller, useFormContext } from 'react-hook-form'
import {
  CFOP_LABEL,
  ORIGEM_LABEL,
  type ProdutoFormData,
} from '@/schemas/produtos/produto_schema'
import { AliquotasEfetivas } from './aliquotas_efetivas'
import {
  Campo,
  CampoAliquota,
  CampoTexto,
  Secao,
  Subsecao,
} from './produto_campos'

export function SecaoImpostosVenda() {
  const { control } = useFormContext<ProdutoFormData>()

  return (
    <Secao titulo="Impostos - Venda">
      <CampoTexto
        nome="impostos_venda.ncm"
        rotulo="NCM"
        placeholder="8 dígitos"
      />
      <CampoTexto
        nome="impostos_venda.cest"
        rotulo="CEST"
        placeholder="7 dígitos"
      />
      <Campo
        id="cfop"
        rotulo="CFOP"
        className="md:col-span-2"
        ajuda={
          <>
            Estes são os únicos CFOPs que a NFC-e permite para produtos.
            <br />
            Com ICMS-ST já retido (CST 60 ou CSOSN 500): 5405, 5656 ou 5667.
            <br />
            Nos demais casos: 5101 a 5104 ou 5115.
          </>
        }
      >
        <Controller
          name="impostos_venda.cfop"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="cfop">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CFOP_LABEL).map(([valor, rotulo]) => (
                  <SelectItem key={valor} value={valor}>
                    {rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </Campo>
      <Campo id="origem" rotulo="Origem">
        <Controller
          name="impostos_venda.origem"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="origem">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ORIGEM_LABEL).map(([valor, rotulo]) => (
                  <SelectItem key={valor} value={valor}>
                    {rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </Campo>
      <Subsecao titulo="ICMS">
        <CampoTexto nome="impostos_venda.cst_icms" rotulo="CST / CSOSN" />
        <CampoAliquota nome="impostos_venda.icms" rotulo="ICMS" />
        <CampoAliquota nome="impostos_venda.fcp" rotulo="FCP" />
      </Subsecao>
      <Subsecao titulo="PIS / Cofins">
        <CampoTexto
          nome="impostos_venda.cst_pis_cofins"
          rotulo="CST PIS / Cofins"
        />
        <CampoAliquota nome="impostos_venda.pis" rotulo="PIS" />
        <CampoAliquota nome="impostos_venda.cofins" rotulo="Cofins" />
      </Subsecao>
      <Subsecao titulo="IBS / CBS">
        <CampoTexto nome="impostos_venda.c_class_trib" rotulo="cClassTrib" />
        <CampoTexto nome="impostos_venda.cst_ibs_cbs" rotulo="CST IBS / CBS" />
        <CampoAliquota nome="impostos_venda.ibs_uf" rotulo="IBS estadual" />
        <CampoAliquota nome="impostos_venda.ibs_mun" rotulo="IBS municipal" />
        <CampoAliquota nome="impostos_venda.reducao_ibs" rotulo="Redução IBS" />
        <CampoAliquota nome="impostos_venda.cbs" rotulo="CBS" />
        <CampoAliquota nome="impostos_venda.reducao_cbs" rotulo="Redução CBS" />
        <CampoAliquota
          nome="impostos_venda.diferimento_ibs_uf"
          rotulo="Diferimento IBS estadual"
        />
        <CampoAliquota
          nome="impostos_venda.diferimento_ibs_mun"
          rotulo="Diferimento IBS municipal"
        />
        <CampoAliquota
          nome="impostos_venda.diferimento_cbs"
          rotulo="Diferimento CBS"
        />
        <AliquotasEfetivas />
        <CampoAliquota
          nome="impostos_venda.imposto_seletivo"
          rotulo="Imposto Seletivo"
        />
      </Subsecao>
    </Secao>
  )
}
