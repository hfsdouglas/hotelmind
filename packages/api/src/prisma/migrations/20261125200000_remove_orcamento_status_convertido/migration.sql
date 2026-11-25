-- O status "convertido" deixou de existir: orçamentos convertidos em reserva
-- ficam "aprovado" e a conversão é identificada pela reserva vinculada.
UPDATE "orcamentos" SET "status" = 'aprovado' WHERE "status" = 'convertido';
