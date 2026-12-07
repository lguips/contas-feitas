import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { THEME_STORAGE_KEY } from '@/shared/composables/useTheme'
import { stubColorScheme } from '@/shared/testing/stubColorScheme'
import ThemeToggle from './ThemeToggle.vue'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  stubColorScheme(false)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ThemeToggle', () => {
  it('offers the three modes in a group named "Tema"', () => {
    const wrapper = mount(ThemeToggle)

    expect(wrapper.get('fieldset legend').text()).toBe('Tema')
    expect(wrapper.findAll('label').map((label) => label.text())).toEqual([
      'Claro',
      'Escuro',
      'Sistema',
    ])
  })

  it('marks the current mode', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    const wrapper = mount(ThemeToggle)

    expect(wrapper.get<HTMLInputElement>('input[value="dark"]').element.checked).toBe(true)
  })

  it('changes and remembers the theme when an option is picked', async () => {
    const wrapper = mount(ThemeToggle)

    await wrapper.get('input[value="dark"]').setValue()

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })
})
