/**
 * Prepara um texto para entrar no XML ou no HTML: remove quebras de linha e
 * espaços das pontas e escapa `&`, `<` e `>`.
 * As aspas ficam como estão, para o texto ser igual ao da forma canônica usada
 * na assinatura.
 */
export function escape_xml(value: string): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
