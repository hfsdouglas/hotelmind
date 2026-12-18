-- Renomeia as colunas para o nome da tag da NFS-e (snake_case)
ALTER TABLE "nfse" RENAME COLUMN "ambiente" TO "tp_amb";
ALTER TABLE "nfse" RENAME COLUMN "numero" TO "n_dps";
ALTER TABLE "nfse" RENAME COLUMN "data_emissao" TO "dh_emi";
ALTER TABLE "nfse" RENAME COLUMN "data_competencia" TO "d_compet";
ALTER TABLE "nfse" RENAME COLUMN "local_prestacao" TO "c_loc_prestacao";
ALTER TABLE "nfse" RENAME COLUMN "codigo_tributacao_nacional" TO "c_trib_nac";
ALTER TABLE "nfse" RENAME COLUMN "codigo_tributacao_municipal" TO "c_trib_mun";
ALTER TABLE "nfse" RENAME COLUMN "codigo_nbs" TO "c_nbs";
ALTER TABLE "nfse" RENAME COLUMN "descricao_servico" TO "x_desc_serv";
ALTER TABLE "nfse" RENAME COLUMN "informacoes_complementares" TO "x_inf_comp";
ALTER TABLE "nfse" RENAME COLUMN "valor_servico" TO "v_serv";
ALTER TABLE "nfse" RENAME COLUMN "desconto_incondicionado" TO "v_desc_incond";
ALTER TABLE "nfse" RENAME COLUMN "desconto_condicionado" TO "v_desc_cond";
ALTER TABLE "nfse" RENAME COLUMN "tributacao_issqn" TO "trib_issqn";
ALTER TABLE "nfse" RENAME COLUMN "retencao_issqn" TO "tp_ret_issqn";
ALTER TABLE "nfse" RENAME COLUMN "aliquota_issqn" TO "p_aliq";
ALTER TABLE "nfse" RENAME COLUMN "tomador" TO "toma";
ALTER TABLE "nfse" RENAME COLUMN "intermediario" TO "interm";
ALTER TABLE "nfse" RENAME COLUMN "tributacao_federal" TO "trib_fed";
ALTER TABLE "nfse" RENAME COLUMN "totais_tributos" TO "tot_trib";
ALTER TABLE "nfse" RENAME COLUMN "chave" TO "chave_acesso";
ALTER TABLE "nfse" RENAME COLUMN "numero_nfse" TO "n_nfse";
ALTER TABLE "nfse" RENAME COLUMN "data_processamento" TO "dh_proc";
ALTER TABLE "nfse" RENAME COLUMN "valor_iss" TO "v_issqn";
ALTER TABLE "nfse" RENAME COLUMN "valor_liquido" TO "v_liq";
ALTER TABLE "nfse_mensagens" RENAME COLUMN "motivo" TO "descricao";

-- Índices com o nome que o Prisma espera
ALTER INDEX "nfse_chave_key" RENAME TO "nfse_chave_acesso_key";
ALTER INDEX "nfse_emitente_id_data_emissao_idx" RENAME TO "nfse_emitente_id_dh_emi_idx";
ALTER INDEX "nfse_emitente_id_ambiente_serie_numero_key" RENAME TO "nfse_emitente_id_tp_amb_serie_n_dps_key";
