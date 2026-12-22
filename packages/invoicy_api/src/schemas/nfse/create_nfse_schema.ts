import { z } from 'zod'

const cpf_schema = z.string().regex(/^\d{11}$/, 'CPF inválido.')
const cnpj_schema = z.string().regex(/^[A-Z0-9]{12}\d{2}$/, 'CNPJ inválido.')
const cmun_schema = z.string().regex(/^\d{7}$/, 'Código do município inválido.')

const endereco_schema = z.object({
  cmun: cmun_schema,
  cep: z.string().regex(/^\d{8}$/, 'CEP inválido.'),
  logradouro: z.string().trim().min(1).max(255),
  numero: z.string().trim().min(1).max(60),
  complemento: z.string().trim().max(156).optional(),
  bairro: z.string().trim().min(1).max(60),
})

const tomador_schema = z
  .union([z.object({ cnpj: cnpj_schema }), z.object({ cpf: cpf_schema })])
  .and(
    z.object({
      nome: z.string().trim().min(1).max(300).optional(),
      endereco: endereco_schema.optional(),
      telefone: z
        .string()
        .regex(/^\d{6,14}$/, 'Telefone inválido.')
        .optional(),
      email: z.email().max(80).optional(),
    })
  )

const tot_trib_schema = z.union([
  z.object({ ind_tot_trib: z.literal(0) }),
  z.object({ p_tot_trib_sn: z.number().min(0).max(100) }),
])

const valor_schema = z.number().nonnegative()

// Intermediário: a DPS usa o mesmo grupo do tomador (`TCInfoPessoa`).
const interm_schema = tomador_schema.describe(
  'Intermediário do serviço. Informe cnpj ou cpf; nome, endereco, telefone e email são opcionais.'
)

const trib_fed_schema = z
  .object({
    piscofins: z
      .object({
        cst: z
          .enum([
            '00',
            '01',
            '02',
            '03',
            '04',
            '05',
            '06',
            '07',
            '08',
            '09',
            '49',
            '50',
            '51',
            '52',
            '53',
            '54',
            '55',
            '56',
            '60',
            '61',
            '62',
            '63',
            '64',
            '65',
            '66',
            '67',
            '70',
            '71',
            '72',
            '73',
            '74',
            '75',
            '98',
            '99',
          ])
          .describe('CST do PIS/COFINS, com dois dígitos. Ex.: "00".'),
        v_bc_pis_cofins: valor_schema
          .optional()
          .describe('Base de cálculo do PIS/COFINS, em reais.'),
        p_aliq_pis: z
          .number()
          .min(0)
          .max(99.99)
          .optional()
          .describe('Alíquota do PIS, em %.'),
        p_aliq_cofins: z
          .number()
          .min(0)
          .max(99.99)
          .optional()
          .describe('Alíquota da COFINS, em %.'),
        v_pis: valor_schema.optional().describe('Valor do PIS, em reais.'),
        v_cofins: valor_schema
          .optional()
          .describe('Valor da COFINS, em reais.'),
        tp_ret_pis_cofins: z
          .enum(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
          .optional()
          .describe(
            'Tipo de retenção: 0 nenhum retido; 1 PIS/COFINS retidos; 2 PIS/COFINS não retidos; 3 PIS/COFINS/CSLL retidos; 4 PIS/COFINS retidos e CSLL não; 5 só PIS retido; 6 só COFINS retida; 7 só CSLL retida; 8 PIS e CSLL retidos; 9 COFINS e CSLL retidas.'
          ),
      })
      .optional()
      .describe('Tributação do PIS/COFINS.'),
    v_ret_cp: valor_schema
      .optional()
      .describe('Valor retido da contribuição previdenciária, em reais.'),
    v_ret_irrf: valor_schema
      .optional()
      .describe('Valor retido do IRRF, em reais.'),
    v_ret_csll: valor_schema
      .optional()
      .describe('Valor retido da CSLL, em reais.'),
  })
  .describe('Tributação federal. Todos os campos são opcionais.')

const unidade_imobiliaria_schema = z.object({
  insc_imob_fisc: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .optional()
    .describe('Inscrição imobiliária fiscal.'),
  c_cib: z
    .string()
    .length(8)
    .describe('Código do Cadastro Imobiliário Brasileiro (8 posições).'),
  endereco: z
    .object({
      cep: z.string().regex(/^\d{8}$/, 'CEP inválido.'),
      logradouro: z.string().trim().min(1).max(255),
      numero: z.string().trim().min(1).max(60),
      complemento: z.string().trim().min(1).max(156).optional(),
      bairro: z.string().trim().min(1).max(60).optional(),
    })
    .describe('Endereço do imóvel.'),
  ajustes_bc_loc_imoveis: z
    .array(
      z.object({
        tp_ajuste: z
          .enum(['01', '02', '03', '04', '99'])
          .describe('Tipo do ajuste da base de cálculo da locação.'),
        x_tp_ajuste: z
          .string()
          .trim()
          .min(1)
          .max(150)
          .optional()
          .describe('Descrição do ajuste (use com o tipo 99).'),
        v_ajuste: valor_schema.describe('Valor do ajuste, em reais.'),
      })
    )
    .optional()
    .describe('Ajustes da base de cálculo da locação do imóvel.'),
})

const ibscbs_schema = z
  .object({
    ind_final: z
      .literal([0, 1])
      .optional()
      .describe('Consumidor final: 0 não; 1 sim.'),
    c_ind_op: z
      .string()
      .regex(/^\d{6}$/, 'Código do indicador da operação inválido.')
      .optional()
      .describe('Indicador da operação (anexo VII da NT 009), com 6 dígitos.'),
    tp_oper: z
      .enum(['1', '2', '3', '4', '5'])
      .optional()
      .describe(
        'Tipo de operação com entes governamentais ou serviços sobre imóveis: 1 fornecimento com pagamento posterior; 2 recebimento com fornecimento já realizado; 3 fornecimento com pagamento já realizado; 4 recebimento com fornecimento posterior; 5 fornecimento e recebimento concomitantes.'
      ),
    tp_ente_gov: z
      .enum(['1', '2', '3', '4'])
      .optional()
      .describe(
        'Ente governamental: 1 União; 2 Estado; 3 Distrito Federal; 4 Município.'
      ),
    ref_nfse: z
      .array(z.string().length(50))
      .optional()
      .describe('Chaves de acesso (50 posições) das NFS-e referenciadas.'),
    imovel: z
      .object({
        cmun: cmun_schema.describe('Município do imóvel (código IBGE).'),
        unidades: z.array(unidade_imobiliaria_schema).optional(),
      })
      .optional()
      .describe('Serviço sobre bem imóvel.'),
    bens_moveis: z
      .array(
        z.object({
          c_ncm: z.string().regex(/^\d{8}$/, 'NCM inválido.'),
          x_ncm: z
            .string()
            .trim()
            .min(1)
            .max(150)
            .describe('Descrição do NCM.'),
          qtd_ncm: z
            .number()
            .int()
            .min(1)
            .max(999)
            .describe('Quantidade do bem.'),
        })
      )
      .max(1000)
      .optional()
      .describe('Bens móveis envolvidos no serviço.'),
    condominios: z
      .object({
        d_venc_orig: z.coerce
          .date()
          .describe('Data de vencimento original (AAAA-MM-DD).'),
        cobrancas: z.array(
          z.object({
            tp_cobranca: z
              .enum(['01', '02', '03', '04', '05', '99'])
              .describe(
                'Tipo de cobrança: 01 condomínio ordinário; 02 condomínio privativo; 03 fundo de promoção e propaganda; 04 impostos e taxas; 05 fundo de reserva; 99 outra.'
              ),
            x_tp_cobranca: z.string().trim().min(1).max(150).optional(),
            v_cobranca: valor_schema.describe('Valor da cobrança, em reais.'),
            detalhes: z
              .array(
                z.object({
                  tp_det_cobranca: z
                    .string()
                    .regex(/^\d{3}$/, 'Tipo de detalhamento inválido.')
                    .describe('Tipo de detalhamento (001 a 036 ou 999).'),
                  x_tp_det_cobranca: z
                    .string()
                    .trim()
                    .min(1)
                    .max(150)
                    .optional(),
                  v_det_cobranca: valor_schema,
                })
              )
              .optional(),
          })
        ),
        descontos: z
          .array(
            z.object({
              tp_desconto: z.enum(['1', '2']).describe('Tipo do desconto.'),
              x_tp_desconto: z.string().trim().min(1).max(150),
              v_desconto: valor_schema,
            })
          )
          .optional(),
      })
      .optional()
      .describe('Cobranças de condomínio.'),
    valores: z
      .object({
        cst: z
          .string()
          .regex(/^\d{3}$/, 'CST do IBS/CBS inválido.')
          .describe('CST do IBS/CBS, com 3 dígitos.'),
        c_class_trib: z
          .string()
          .regex(/^\d{6}$/, 'Classificação tributária inválida.')
          .describe('Classificação tributária do IBS/CBS, com 6 dígitos.'),
        c_cred_pres: z
          .string()
          .regex(/^\d{2}$/, 'Código do crédito presumido inválido.')
          .optional(),
        trib_regular: z
          .object({
            cst_reg: z.string().regex(/^\d{3}$/),
            c_class_trib_reg: z.string().regex(/^\d{6}$/),
          })
          .optional()
          .describe('Tributação regular.'),
        diferimento: z
          .object({
            p_dif_uf: z.number().min(0).max(100),
            p_dif_mun: z.number().min(0).max(100),
            p_dif_cbs: z.number().min(0).max(100),
          })
          .optional()
          .describe('Percentuais de diferimento, em %.'),
      })
      .describe(
        'Tributação do IBS/CBS. Obrigatório quando o grupo é informado.'
      ),
  })
  .describe(
    'IBS/CBS (NT 009). Omita o grupo se a nota não usa; se informar, preencha valores.'
  )

// Na resposta os grupos voltam como foram salvos, sem validar a forma.
const grupo_schema = z.record(z.string(), z.unknown())

export const create_nfse_body_schema = z.object({
  emitente_id: z.uuid(),
  tp_amb: z.literal([1, 2]),
  serie: z.number().int().min(0).max(99999),
  n_dps: z.number().int().min(1).max(999_999_999_999_999),
  d_compet: z.coerce.date(),
  c_loc_prestacao: cmun_schema,
  c_trib_nac: z.string().regex(/^\d{6}$/, 'Código de tributação inválido.'),
  c_trib_mun: z.string().trim().min(1).max(3).nullish(),
  c_nbs: z
    .string()
    .regex(/^\d{9}$/, 'NBS inválido.')
    .nullish(),
  x_desc_serv: z.string().trim().min(1).max(2000),
  x_inf_comp: z.string().trim().max(2000).nullish(),
  v_serv: z.number().positive(),
  v_desc_incond: z.number().nonnegative().nullish(),
  v_desc_cond: z.number().nonnegative().nullish(),
  trib_issqn: z.literal([1, 2, 3, 4]),
  tp_ret_issqn: z.literal([1, 2, 3]),
  p_aliq: z.number().min(0).max(100).nullish(),
  toma: tomador_schema.nullish(),
  interm: interm_schema.nullish(),
  trib_fed: trib_fed_schema.nullish(),
  tot_trib: tot_trib_schema,
  ibscbs: ibscbs_schema.nullish(),
})

export const nfse_response_schema = create_nfse_body_schema.extend({
  id: z.string(),
  status: z.enum([
    'salva',
    'pendente',
    'rejeitada',
    'autorizada',
    'cancelada',
    'substituida',
  ]),
  dh_emi: z.date(),
  d_compet: z.date(),
  c_trib_mun: z.string().nullable(),
  c_nbs: z.string().nullable(),
  x_inf_comp: z.string().nullable(),
  v_desc_incond: z.number().nullable(),
  v_desc_cond: z.number().nullable(),
  p_aliq: z.number().nullable(),
  toma: tomador_schema.nullable(),
  interm: grupo_schema.nullable(),
  trib_fed: grupo_schema.nullable(),
  ibscbs: grupo_schema.nullable(),
  chave_acesso: z.string().nullable(),
  n_nfse: z.string().nullable(),
  dh_proc: z.date().nullable(),
  v_issqn: z.number().nullable(),
  v_liq: z.number().nullable(),
  xml: z.string().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
})

export const error_response_schema = z.object({ message: z.string() })

export type CreateNfseBody = z.infer<typeof create_nfse_body_schema>
