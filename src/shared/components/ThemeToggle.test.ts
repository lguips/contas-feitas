import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { THEME_STORAGE_KEY } from '@/shared/composables/useTheme'
import { stubColorScheme } from '@/shared/testing/stubColorScheme'
import ThemeToggle from './ThemeToggle.vue'

const isPageDark = () => document.documentElement.classList.contains('dark')

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ThemeToggle', () => {
  it('is a button that says what the click will do', () => {
    stubColorScheme(false)

    const wrapper = mount(ThemeToggle)

    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.attributes('aria-label')).toBe('Usar tema escuro')
  })

  it('switches back and forth, remembering the choice', async () => {
    stubColorScheme(false)
    const wrapper = mount(ThemeToggle)

    await wrapper.trigger('click')

    expect(isPageDark()).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(wrapper.attributes('aria-label')).toBe('Usar tema claro')

    await wrapper.trigger('click')

    expect(isPageDark()).toBe(false)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('starts from the system theme and follows it until the first click', async () => {
    const system = stubColorScheme(true)
    const wrapper = mount(ThemeToggle)
    expect(wrapper.attributes('aria-label')).toBe('Usar tema claro')

    system.change(false)
    await nextTick()

    expect(wrapper.attributes('aria-label')).toBe('Usar tema escuro')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })
})
