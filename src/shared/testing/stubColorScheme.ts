import { vi } from 'vitest'

/** jsdom has no matchMedia. This stub answers the color scheme query and can change it later. */
export function stubColorScheme(prefersDark: boolean) {
  const target = new EventTarget()
  const media = Object.assign(target, { matches: prefersDark })
  vi.stubGlobal('matchMedia', () => media)

  return {
    change(nextPrefersDark: boolean) {
      media.matches = nextPrefersDark
      target.dispatchEvent(Object.assign(new Event('change'), { matches: nextPrefersDark }))
    },
  }
}
