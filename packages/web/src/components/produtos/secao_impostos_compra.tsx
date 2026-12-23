import { CampoAliquota, CampoMarcacao, Secao, Subsecao } from './produto_campos'

export function SecaoImpostosCompra() {
  return (
    <Secao titulo="Impostos - Compra">
      <CampoAliquota nome="impostos_compra.ipi" rotulo="IPI" />
      <CampoAliquota nome="impostos_compra.ii" rotulo="Imposto de Importação" />
      <CampoMarcacao
        nome="impostos_compra.credita_ipi"
        rotulo="IPI gera crédito"
        className="md:col-span-4"
      />
      <Subsecao titulo="ICMS">
        <CampoAliquota nome="impostos_compra.icms" rotulo="ICMS" />
        <CampoAliquota nome="impostos_compra.icms_st" rotulo="ICMS-ST" />
        <CampoAliquota nome="impostos_compra.fcp_st" rotulo="FCP-ST" />
        <CampoAliquota
          nome="impostos_compra.difal"
          rotulo="DIFAL / antecipação"
        />
        <CampoMarcacao
          nome="impostos_compra.credita_icms"
          rotulo="ICMS gera crédito"
          className="md:col-span-4"
        />
      </Subsecao>
      <Subsecao titulo="PIS / Cofins">
        <CampoAliquota nome="impostos_compra.pis" rotulo="PIS" />
        <CampoAliquota nome="impostos_compra.cofins" rotulo="Cofins" />
        <CampoMarcacao
          nome="impostos_compra.credita_pis_cofins"
          rotulo="PIS / Cofins geram crédito"
          className="md:col-span-4"
        />
      </Subsecao>
      <Subsecao titulo="IBS / CBS">
        <CampoAliquota nome="impostos_compra.cbs" rotulo="CBS" />
        <CampoAliquota nome="impostos_compra.ibs" rotulo="IBS" />
        <CampoAliquota
          nome="impostos_compra.imposto_seletivo"
          rotulo="Imposto Seletivo"
        />
        <CampoMarcacao
          nome="impostos_compra.credita_cbs_ibs"
          rotulo="CBS / IBS geram crédito"
          className="md:col-span-4"
        />
      </Subsecao>
    </Secao>
  )
}
