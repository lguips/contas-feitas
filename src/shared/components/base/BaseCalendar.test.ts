import { describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import BaseCalendar from './BaseCalendar.vue'
import type { MarkFor } from '@/shared/core/calendar'

const markFor: MarkFor = ({ month, day }) => {
  if (month === 5 && day === 14) return { kinds: ['blocked'], note: 'Não pode começar na sexta.' }
  if (month === 4 && day === 30) return { kinds: ['payment'], note: 'Pagamento', tag: 'paga' }
}

const mountCalendar = (props: Record<string, unknown> = {}) =>
  mount(BaseCalendar, {
    attachTo: document.body,
    props: {
      label: 'Início das férias',
      modelValue: { year: 2027, month: 5, day: 3 },
      markFor,
      ...props,
    },
  })

const button = (wrapper: VueWrapper, name: string) => wrapper.get(`button[aria-label^="${name}"]`)

const shownMonth = (wrapper: VueWrapper) => {
  const id = wrapper.get('[role="grid"]').attributes('aria-labelledby')

  return wrapper.get(`[id="${id}"]`).text()
}

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseCalendar', () => {
  it('opens on the month of the picked day, in a grid named by it', () => {
    const wrapper = mountCalendar()

    expect(shownMonth(wrapper)).toBe('maio de 2027')
    expect(wrapper.attributes('aria-label')).toBe('Início das férias, maio de 2027')
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('3')
  })

  it('names each day in full, with the reason of its mark', () => {
    const wrapper = mountCalendar()

    const names = wrapper.findAll('button').map((day) => day.attributes('aria-label'))

    expect(names).toContain('segunda-feira, 3 de maio de 2027')
    expect(names).toContain('sexta-feira, 14 de maio de 2027. Não pode começar na sexta.')
  })

  it('picks any day, including one marked as blocked', async () => {
    const wrapper = mountCalendar()

    await button(wrapper, 'sexta-feira, 14 de maio').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[{ year: 2027, month: 5, day: 14 }]])
  })

  it('keeps the day picked when it is picked again', async () => {
    const wrapper = mountCalendar()

    await button(wrapper, 'segunda-feira, 3 de maio').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[{ year: 2027, month: 5, day: 3 }]])
  })

  it('writes the short word of a mark, even on a day of the month before', () => {
    const wrapper = mountCalendar()

    expect(button(wrapper, 'sexta-feira, 30 de abril').text()).toContain('paga')
  })

  it('follows the picked day to another month', async () => {
    const wrapper = mountCalendar()

    await wrapper.setProps({ modelValue: { year: 2027, month: 7, day: 5 } })

    expect(shownMonth(wrapper)).toBe('julho de 2027')
  })

  it('turns the pages with the arrows', async () => {
    const wrapper = mountCalendar()

    await button(wrapper, 'Próximo mês').trigger('click')

    expect(shownMonth(wrapper)).toBe('junho de 2027')

    await button(wrapper, 'Mês anterior').trigger('click')
    await button(wrapper, 'Mês anterior').trigger('click')

    expect(shownMonth(wrapper)).toBe('abril de 2027')
  })

  it('stops at the first and last day allowed', async () => {
    const wrapper = mountCalendar({
      min: { year: 2027, month: 5, day: 2 },
      max: { year: 2027, month: 5, day: 28 },
    })

    expect(button(wrapper, 'Mês anterior').attributes()).toHaveProperty('disabled')
    expect(button(wrapper, 'Próximo mês').attributes()).toHaveProperty('disabled')

    await button(wrapper, 'sábado, 1 de maio').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('moves between days with the arrow keys, reaching the blocked ones', async () => {
    const wrapper = mountCalendar({ modelValue: { year: 2027, month: 5, day: 13 } })
    const start = button(wrapper, 'quinta-feira, 13 de maio')

    expect(start.attributes('tabindex')).toBe('0')

    await start.trigger('keydown', { key: 'ArrowRight', code: 'ArrowRight' })
    await flushPromises()

    expect(document.activeElement).toBe(button(wrapper, 'sexta-feira, 14 de maio').element)
  })

  it('explains the marks in a legend', () => {
    const wrapper = mountCalendar({ legend: [{ kind: 'holiday', label: 'Feriado' }] })

    expect(wrapper.findAll('li').map((item) => item.text())).toEqual(['Feriado'])
  })
})
