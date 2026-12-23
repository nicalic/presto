import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

window.matchMedia =
  window.matchMedia ||
  ((query) => ({
    matches: false,
    media: query,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }))

// Allow UI assertions to observe the two-second autosave window.
configure({ asyncUtilTimeout: 4500 })

// jsdom does not measure layout; browser tests exercise real resize observers.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// runs a clean after each test case (e.g. clearing jsdom)
afterEach(() => {
  cleanup()
})
