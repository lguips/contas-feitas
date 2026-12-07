import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useChartTheme } from './useChartTheme'

// jsdom does not load tokens.css, so the tokens are faked: they answer for the class on <html>.
function stubTokens() {
  vi.spyOn(window, 'getComputedStyle').mockImplementation(() => {
    const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    return {
      getPropertyValue: (name: string) => ` ${theme}${name}`,
    } as CSSStyleDeclaration
  })
}

describe('useChartTheme', () => {
  let scope: ReturnType<typeof effectScope>

  beforeEach(() => {
    stubTokens()
    scope = effectScope()
  })

  afterEach(() => {
    scope.stop()
    document.documentElement.classList.remove('dark')
    vi.restoreAllMocks()
  })

  it('reads the series colors from the css tokens', () => {
    const { colors } = scope.run(useChartTheme)!

    expect(colors.value).toMatchObject({
      price: 'light--primary',
      sac: 'light--chart-sac',
      interest: 'light--chart-interest',
    })
  })

  it('reads the colors again when the theme changes', async () => {
    const { colors, baseOptions } = scope.run(useChartTheme)!

    document.documentElement.classList.add('dark')
    await nextTick()

    expect(colors.value.price).toBe('dark--primary')
    expect(baseOptions.value.scales.y.grid.color).toBe('dark--grid')
  })

  it('stops following the theme when its scope is disposed', async () => {
    const { colors } = scope.run(useChartTheme)!

    scope.stop()
    document.documentElement.classList.add('dark')
    await nextTick()

    expect(colors.value.price).toBe('light--primary')
  })
})
