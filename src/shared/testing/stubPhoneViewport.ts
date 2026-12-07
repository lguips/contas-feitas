import { vi } from 'vitest'

/** jsdom has no matchMedia. This stub answers like a phone: only max-width queries match. */
export function stubPhoneViewport() {
  vi.stubGlobal('matchMedia', (query: string) =>
    Object.assign(new EventTarget(), { matches: query.includes('max-width') }),
  )
}
