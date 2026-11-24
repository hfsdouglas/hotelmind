import { vi } from 'vitest'

/**
 * Stubs `window.Image` so any `src` is reported as failed to load (fires
 * `error`/`onerror`). Pair with `vi.unstubAllGlobals()` in `afterEach`.
 */
export function stub_image_failed() {
  class FailedImage extends EventTarget {
    crossOrigin: string | null = null
    referrerPolicy = ''
    complete = false
    naturalWidth = 0
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    #src = ''

    get src() {
      return this.#src
    }

    set src(value: string) {
      this.#src = value
      queueMicrotask(() => {
        this.dispatchEvent(new Event('error'))
        this.onerror?.()
      })
    }
  }
  vi.stubGlobal('Image', FailedImage)
}
