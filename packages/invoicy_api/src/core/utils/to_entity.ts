/** Tipo como o banco devolve: uniões de literais viram `string` ou `number`. */
type Widen<T> = T extends string ? string : T extends number ? number : T

type Row<Props> = { [Key in keyof Props]: Widen<Props[Key]> }

/**
 * Converte uma linha do banco na entidade informada.
 * O compilador ainda acusa campo ausente ou de outro tipo, mas não valida os
 * valores das uniões: eles precisam ter sido validados antes de salvar.
 */
export function to_entity<Props, Entity>(
  entity: new (props: Props) => Entity,
  row: Row<Props>
) {
  return new entity(row as Props)
}
