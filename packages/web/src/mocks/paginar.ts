import type { PaginatedResponse } from '@hotelmind/contracts'

/** Builds the pagination contract response (`{ data, meta }`) from a list. */
export function paginar<T>(
  itens: T[],
  pagina = 1,
  limite = 50
): PaginatedResponse<T> {
  const inicio = (pagina - 1) * limite
  return {
    data: itens.slice(inicio, inicio + limite),
    meta: {
      pagina,
      limite,
      total: itens.length,
      ultima_pagina: Math.max(1, Math.ceil(itens.length / limite)),
    },
  }
}
