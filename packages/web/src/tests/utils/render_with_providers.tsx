import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

interface RenderWithProvidersOptions {
  /** Initial URL of the MemoryRouter. Defaults to `/`. */
  route?: string
  /** When set, `ui` is mounted at this route path instead of matching everything. */
  path?: string
}

/**
 * Renders `ui` inside a fresh QueryClient (no retries) and a MemoryRouter.
 * Returns the RTL result plus the `client` so specs can spy on invalidations.
 */
export function render_with_providers(
  ui: ReactElement,
  { route = '/', path }: RenderWithProvidersOptions = {}
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const result = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        {path ? (
          <Routes>
            <Route path={path} element={ui} />
          </Routes>
        ) : (
          ui
        )}
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { ...result, client }
}
