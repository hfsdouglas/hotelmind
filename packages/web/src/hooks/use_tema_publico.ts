import type { FnrhTemaPublico } from '@hotelmind/contracts'
import { useEffect, useMemo } from 'react'
import { resolver_variaveis_tema_publico } from '@/lib/tema_publico_fnrh'

/**
 * Aplica a paleta do hotel como variáveis CSS inline em `<html>` enquanto a
 * página está montada: herdada por portais Radix e com precedência sobre `.dark`.
 * Não toca na classe `dark` nem no localStorage.
 */
export function useTemaPublico(tema: FnrhTemaPublico | null): void {
  const variaveis = useMemo(() => resolver_variaveis_tema_publico(tema), [tema])

  useEffect(() => {
    const raiz = document.documentElement
    const nomes = Object.keys(variaveis)
    for (const nome of nomes) raiz.style.setProperty(nome, variaveis[nome])
    return () => {
      for (const nome of nomes) raiz.style.removeProperty(nome)
    }
  }, [variaveis])
}
