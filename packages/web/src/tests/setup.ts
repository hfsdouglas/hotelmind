import '@testing-library/jest-dom'
import { configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { reset_cep_lookup_requests } from '@/mocks/ceps/ceps_handlers'
import { reset_guests_store } from '@/mocks/guests/guests_handlers'
import { reset_orcamentos_com_descontos } from '@/mocks/orcamentos/orcamentos_handlers'
import { reset_perfil_state } from '@/mocks/perfil/perfil_handlers'
import { reset_reservas_fixtures } from '@/mocks/reservas/reservas_handlers'
import { server } from '@/mocks/server'
import { reset_stations_store } from '@/mocks/stations/stations_handlers'

// waitFor/findBy default to 1s, too short when the suite runs in parallel
configure({ asyncUtilTimeout: 5000 })

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  reset_reservas_fixtures()
  reset_orcamentos_com_descontos()
  reset_perfil_state()
  reset_guests_store()
  reset_cep_lookup_requests()
  reset_stations_store()
})
afterAll(() => server.close())

// jsdom does not implement window.matchMedia — provide a minimal stub
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// jsdom does not implement ResizeObserver — Radix UI (e.g. Checkbox's bubble
// input) relies on it unconditionally whenever mounted, so provide a no-op stub
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, 'ResizeObserver', {
  writable: true,
  value: ResizeObserverStub,
})

window.HTMLElement.prototype.scrollIntoView = vi.fn()
window.HTMLElement.prototype.hasPointerCapture = vi.fn()
window.HTMLElement.prototype.setPointerCapture = vi.fn()
window.HTMLElement.prototype.releasePointerCapture = vi.fn()

if (typeof window !== 'undefined') {
  const createStorageMock = () => {
    let store: Record<string, string> = {}
    return {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = String(value)
      },
      removeItem: (key: string) => {
        delete store[key]
      },
      clear: () => {
        store = {}
      },
      get length() {
        return Object.keys(store).length
      },
      key: (index: number) => Object.keys(store)[index] ?? null,
    }
  }

  const storageMock = createStorageMock()

  Object.defineProperty(window, 'localStorage', {
    value: storageMock,
    writable: true,
    configurable: true,
  })

  Object.defineProperty(globalThis, 'localStorage', {
    value: storageMock,
    writable: true,
    configurable: true,
  })
}
