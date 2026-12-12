/** Simulated network latency (300-800 ms) so skeletons and transitions show. */
export function delay(min_ms = 300, max_ms = 800): Promise<void> {
  const ms = Math.round(min_ms + Math.random() * (max_ms - min_ms))
  return new Promise(resolve => setTimeout(resolve, ms))
}
