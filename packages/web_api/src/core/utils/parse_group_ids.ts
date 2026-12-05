/** Splits the comma-separated `users.grupos_ids` column. */
export function parse_group_ids(grupos_ids: string | null | undefined) {
  return (grupos_ids ?? '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean)
}
