// MOCK: replace by GET /pdv/comandas/:id
import type { PdvComanda } from '@/types/pdv'
import { delay } from '../delay'
import { comandas } from './data'

export async function getComanda(id: string): Promise<PdvComanda> {
  await delay()
  const comanda = comandas.get(id)
  if (!comanda) throw new Error('Comanda não encontrada.')
  return structuredClone(comanda)
}
