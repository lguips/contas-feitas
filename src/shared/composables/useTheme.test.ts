import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import indexHtml from '../../../index.html?raw'
import { stubColorScheme } from '@/shared/testing/stubColorScheme'
import { THEME_STORAGE_KEY, useTheme } from './useTheme'

const isPageDark = () => document.documentElement.classList.contains('dark')

let scope = effectScope()

function setup() {
  return scope.run(() => useTheme())!
}

beforeEach(() => {
  scope = effectScope()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useTheme', () => {
  it('follows the system by default, without storing anything', () => {
    stubColorScheme(true)

    const { mode, isDark } = setup()

    expect(mode.value).toBe('system')
    expect(isDark.value).toBe(true)
    expect(isPageDark()).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('applies and remembers the chosen mode', async () => {
    stubColorScheme(false)
    const { mode } = setup()

    mode.value = 'dark'
    await nextTick()

    expect(isPageDark()).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('starts from the remembered mode, even against the system', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    stubColorScheme(true)

    const { mode } = setup()

    expect(mode.value).toBe('light')
    expect(isPageDark()).toBe(false)
  })

  it('ignores an unknown stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia')
    stubColorScheme(false)

    expect(setup().mode.value).toBe('system')
  })

  it('reacts to system changes only in system mode', async () => {
    const system = stubColorScheme(false)
    const { mode } = setup()

    system.change(true)
    await nextTick()
    expect(isPageDark()).toBe(true)

    mode.value = 'light'
    await nextTick()
    system.change(false)
    system.change(true)
    await nextTick()
    expect(isPageDark()).toBe(false)
  })

  it('stops listening to the system when disposed', async () => {
    const system = stubColorScheme(false)
    const { isDark } = setup()

    scope.stop()
    system.change(true)
    await nextTick()

    expect(isDark.value).toBe(false)
  })

  it('still works when the browser blocks storage', async () => {
    stubColorScheme(false)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { mode } = setup()

    mode.value = 'dark'
    await nextTick()

    expect(isPageDark()).toBe(true)
  })
})

// The script that avoids the flash must reach the same result as the composable.
describe('theme script in index.html', () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)![1]!

  it.each([
    { stored: null, system: false, dark: false },
    { stored: null, system: true, dark: true },
    { stored: 'system', system: true, dark: true },
    { stored: 'light', system: true, dark: false },
    { stored: 'dark', system: false, dark: true },
  ])('stored $stored, system dark $system', ({ stored, system, dark }) => {
    if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored)
    stubColorScheme(system)

    new Function(script)()

    expect(isPageDark()).toBe(dark)
    expect(setup().isDark.value).toBe(dark)
  })
})
