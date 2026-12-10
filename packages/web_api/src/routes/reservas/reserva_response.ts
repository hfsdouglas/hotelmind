import type { Reserva } from '@/core/entities/reserva'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'

/** A guest position (pivot row or virtual) as the HTTP `Hospede` shape. */
export function hospede_to_response(h: ReservaHospede) {
  return {
    id: h.id,
    hospede_id: h.hospede_id,
    posicao: h.posicao,
    ficha_status: h.ficha_status,
    preenchido_por: h.preenchido_por,
    preenchido_em: h.preenchido_em ? h.preenchido_em.toISOString() : null,
    nome_completo: h.nome_completo,
    nacionalidade: h.nacionalidade,
    data_nascimento: h.data_nascimento,
    sexo: h.sexo,
    profissao: h.profissao,
    tipo_documento: h.tipo_documento,
    numero_documento: h.numero_documento,
    logradouro: h.logradouro,
    numero_endereco: h.numero_endereco,
    complemento: h.complemento,
    bairro: h.bairro,
    cidade: h.cidade,
    estado: h.estado,
    cep: h.cep,
    endereco_estrangeiro: h.endereco_estrangeiro,
    cmun: h.cmun,
    pais_residencia: h.pais_residencia,
    telefone: h.telefone,
    email: h.email,
    motivo_viagem: h.motivo_viagem,
    meio_transporte: h.meio_transporte,
    responsavel_posicao: h.responsavel_posicao,
  }
}

export function reserva_to_response(r: Reserva) {
  return {
    id: r.id,
    hotel_id: r.hotel_id,
    codigo: r.codigo,
    titular_nome: r.titular_nome,
    titular_telefone: r.titular_telefone,
    titular_email: r.titular_email,
    quarto_id: r.quarto_id,
    regime_alimentacao_id: r.regime_alimentacao_id,
    parceiro_id: r.parceiro_id ?? r.parceiro_comercial_id,
    parceiro_comercial_id: r.parceiro_comercial_id,
    check_in: r.check_in,
    check_out: r.check_out,
    quantidade_adultos: r.quantidade_adultos,
    quantidade_criancas: r.quantidade_criancas,
    quantidade_pets: r.quantidade_pets,
    valor_total: r.valor_total,
    valor_bruto_total: r.valor_bruto_total,
    desconto_tipo: r.desconto_tipo,
    desconto_valor: r.desconto_valor,
    valor_desconto_total: r.valor_desconto_total,
    cupom_desconto: r.cupom_desconto,
    desconto_autorizado_por_id: r.desconto_autorizado_por_id,
    detalhamento_diarias: r.detalhamento_diarias.map(n => ({
      ...n,
      vlbruto: n.vlbruto ?? n.valor_diaria,
      pcdesconto: n.pcdesconto ?? 0,
      vlliquido: n.vlliquido ?? n.valor_diaria,
    })),
    status: r.status,
    token_fnrh: r.token_fnrh,
    token_fnrh_ativo: r.token_fnrh_ativo,
    fnrh_enviada_em: r.fnrh_enviada_em ? r.fnrh_enviada_em.toISOString() : null,
    check_in_realizado_em: r.check_in_realizado_em
      ? r.check_in_realizado_em.toISOString()
      : null,
    check_out_realizado_em: r.check_out_realizado_em
      ? r.check_out_realizado_em.toISOString()
      : null,
    fichas_preenchidas: r.fichas_preenchidas,
    total_hospedes: r.total_hospedes,
    observacoes: r.observacoes,
    orcamento_id: r.orcamento_id ?? null,
    quarto: r.quarto,
    regime_alimentacao: r.regime_alimentacao,
    parceiro: r.parceiro ?? r.parceiro_comercial,
    parceiro_comercial: r.parceiro ?? r.parceiro_comercial,
    hospedes: r.posicoes_hospedes.map(hospede_to_response),
    criado_em: r.created_at.toISOString(),
    atualizado_em: r.updated_at.toISOString(),
  }
}
