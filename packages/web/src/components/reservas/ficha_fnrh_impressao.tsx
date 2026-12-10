import type { ReactNode } from 'react'
import {
  OPCOES_DOCUMENTO,
  OPCOES_GENERO,
  OPCOES_MOTIVO,
  OPCOES_TRANSPORTE,
} from '@/lib/fnrh_impressao'
import type { FichaImpressao, MarcaHotel } from '@/types/fnrh_impressao'

const TITULO_FICHA = 'FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES'
const LOGO_ALTURA_CLASSE = 'max-h-12 w-auto object-contain'
const CAIXA_CLASSE = 'border border-black'

interface FichaFnrhImpressaoProps {
  ficha: FichaImpressao
  marca: MarcaHotel | null
}

function Marca({ marca }: { marca: MarcaHotel | null }) {
  if (!marca) return null
  if (marca.tipo === 'logo') {
    return (
      <img src={marca.src} alt={marca.alt} className={LOGO_ALTURA_CLASSE} />
    )
  }
  return <p className="text-base font-semibold">{marca.texto}</p>
}

function Campo({
  rotulo,
  valor = '',
  className = '',
}: {
  rotulo: string
  valor?: string
  className?: string
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: static print sheet, not interactive
    <div
      role="group"
      aria-label={rotulo}
      className={`${CAIXA_CLASSE} min-h-[13mm] px-1.5 py-0.5 ${className}`}
    >
      <span className="block text-[8px] leading-tight">{rotulo}</span>
      <span className="block text-xs font-medium leading-tight">{valor}</span>
    </div>
  )
}

function Linha({
  colunas,
  children,
}: {
  colunas: string
  children: ReactNode
}) {
  return <div className={`grid gap-1 ${colunas}`}>{children}</div>
}

function Opcoes({
  rotulo,
  opcoes,
  marcada,
  colunas,
  className = '',
}: {
  rotulo: string
  opcoes: readonly string[]
  marcada: string
  colunas: string
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-readonly="true"
      aria-label={rotulo}
      className={`${CAIXA_CLASSE} px-1.5 py-0.5 ${className}`}
    >
      <span className="block text-[8px] leading-tight">{rotulo}</span>
      <div className={`mt-0.5 grid gap-x-2 gap-y-0.5 ${colunas}`}>
        {opcoes.map(opcao => (
          // biome-ignore lint/a11y/useSemanticElements: static print sheet, not interactive
          // biome-ignore lint/a11y/useFocusableInteractive: static print sheet, not interactive
          <span
            key={opcao}
            role="radio"
            aria-checked={opcao === marcada}
            className="flex items-center gap-1 text-[9px] leading-tight"
          >
            <span aria-hidden="true">{opcao === marcada ? '●' : '○'}</span>
            {opcao}
          </span>
        ))}
      </div>
    </div>
  )
}

function CaixaReservada({
  titulo,
  children,
  colunas,
}: {
  titulo: string
  children: ReactNode
  colunas: string
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: static print sheet, not interactive
    <div
      role="group"
      aria-label={titulo}
      className={`${CAIXA_CLASSE} px-1.5 py-1`}
    >
      <p className="mb-1 text-center text-[9px] font-bold">{titulo}</p>
      <div className={`grid gap-1 ${colunas}`}>{children}</div>
    </div>
  )
}

export function FichaFnrhImpressao({ ficha, marca }: FichaFnrhImpressaoProps) {
  return (
    <article
      aria-label={`Ficha FNRH - Hóspede ${ficha.ordem} de ${ficha.total}`}
      className="mx-auto mb-6 w-[210mm] break-after-page break-inside-avoid space-y-1 bg-white p-[12mm] text-black shadow last:break-after-auto print:mb-0 print:h-[272mm] print:w-auto print:overflow-hidden print:p-0 print:shadow-none"
    >
      <header className="flex items-center justify-between gap-3 pb-1">
        <h1 className="text-sm font-bold">{TITULO_FICHA}</h1>
        <Marca marca={marca} />
      </header>

      <Linha colunas="grid-cols-[2fr_1fr]">
        <Campo rotulo="Nome completo - Full name" valor={ficha.nome} />
        <Campo rotulo="CPF" valor={ficha.cpf} />
      </Linha>

      <Linha colunas="grid-cols-[1.4fr_1fr_1fr]">
        <Opcoes
          rotulo="Documento de identificação - Travel Document"
          opcoes={OPCOES_DOCUMENTO}
          marcada={ficha.documento}
          colunas="grid-cols-1"
        />
        <Campo
          rotulo="Nº do documento - Document number"
          valor={ficha.numero_documento}
        />
        <Campo rotulo="Órgão emissor - Issuing country" />
      </Linha>

      <Linha colunas="grid-cols-[1fr_1fr_1fr_1fr]">
        <Opcoes
          rotulo="Gênero - Gender"
          opcoes={OPCOES_GENERO}
          marcada={ficha.genero}
          colunas="grid-cols-1"
        />
        <Campo rotulo="Nasc - Birth date" valor={ficha.nascimento} />
        <Campo
          rotulo="Nacionalidade - Citizenship"
          valor={ficha.nacionalidade}
        />
        <Campo rotulo="Profissão - Occupation" valor={ficha.profissao} />
      </Linha>

      <Linha colunas="grid-cols-3">
        <Campo rotulo="Telefone - Phone" valor={ficha.telefone} />
        <Campo rotulo="Celular - Cell Phone" />
        <Campo rotulo="Email" valor={ficha.email} />
      </Linha>

      <Linha colunas="grid-cols-[4fr_1fr]">
        <Campo
          rotulo="Residência permanente - Permanent Address"
          valor={ficha.residencia}
        />
        <Campo rotulo="Número - Number" valor={ficha.numero} />
      </Linha>

      <Linha colunas="grid-cols-[2fr_1fr_1fr_1.4fr]">
        <Campo rotulo="Cidade - City" valor={ficha.cidade} />
        <Campo rotulo="Estado - State" valor={ficha.estado} />
        <Campo rotulo="CEP - ZIP Code" valor={ficha.cep} />
        <Campo rotulo="País - Country" valor={ficha.pais} />
      </Linha>

      <Linha colunas="grid-cols-2">
        <Campo rotulo="Facebook (opcional)" />
        <Campo rotulo="Instagram (opcional)" />
      </Linha>

      <Linha colunas="grid-cols-2">
        <Campo rotulo="Última procedência - Arriving from" />
        <Campo rotulo="Próximo destino - Next destination" />
      </Linha>

      <Opcoes
        rotulo="Meio de transporte - Arriving by"
        opcoes={OPCOES_TRANSPORTE}
        marcada={ficha.transporte}
        colunas="grid-cols-4"
      />

      <Linha colunas="grid-cols-[3fr_1fr]">
        <Campo rotulo="Modelo - Model" />
        <Campo rotulo="Placa - Plate" />
        <div />
      </Linha>

      <Opcoes
        rotulo="Motivo da viagem - Purpose of trip"
        opcoes={OPCOES_MOTIVO}
        marcada={ficha.motivo}
        colunas="grid-cols-3"
      />

      <div className="pt-8 text-center">
        <div className="mx-auto w-2/3 border-t border-black pt-0.5 text-[10px]">
          Assinatura do Hóspede - Hospede signature
        </div>
      </div>

      <div className="pt-3">
        <CaixaReservada
          titulo="PARA USO DO MEIO DE HOSPEDAGEM"
          colunas="grid-cols-4"
        >
          <Campo rotulo="UH nº - Room" valor={ficha.uh} />
          <Campo rotulo="Check-in" valor={ficha.check_in} />
          <Campo rotulo="Hora - Time" />
          <Campo
            rotulo="Acompanhantes nº - Companions"
            valor={ficha.acompanhantes}
          />
          <Campo rotulo="FNRH nº" valor={ficha.codigo_reserva} />
          <Campo rotulo="Check-out" valor={ficha.check_out} />
          <Campo rotulo="Hora - Time" />
          <Campo rotulo="Registro - Record" />
        </CaixaReservada>
      </div>
    </article>
  )
}
