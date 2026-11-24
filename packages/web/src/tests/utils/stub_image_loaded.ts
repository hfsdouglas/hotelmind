import { vi } from 'vitest'

/**
 * jsdom never loads images, so Radix Avatar never renders its `<img>`.
 * Stubs `window.Image` so any `src` is reported as loaded. Pair with
 * `vi.unstubAllGlobals()` in `afterEach`.
 *
 * Radix Avatar listens with `addEventListener('load' | 'error')` and reads
 * `complete` / `naturalWidth` from the event target, so the stub is an
 * `EventTarget` exposing them.
 */
export function stub_image_loaded() {
  class LoadedImage extends EventTarget {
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
        this.complete = true
        this.naturalWidth = 1
        this.dispatchEvent(new Event('load'))
        this.onload?.()
      })
    }
  }
  vi.stubGlobal('Image', LoadedImage)
}
