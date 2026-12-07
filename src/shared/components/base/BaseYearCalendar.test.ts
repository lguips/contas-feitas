import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseYearCalendar from './BaseYearCalendar.vue'
import type { MarkFor } from '@/shared/core/calendar'

const markFor: MarkFor = ({ month, day }) => {
  if (month === 5 && day === 1) return { kinds: ['holiday'], note: 'Dia do Trabalho' }
}

const mountYear = () =>
  mount(BaseYearCalendar, {
    props: { year: 2027, markFor, legend: [{ kind: 'holiday', label: 'Feriado' }] },
  })

describe('BaseYearCalendar', () => {
  it('shows the twelve months', () => {
    const wrapper = mountYear()

    const names = wrapper.findAll('h3').map((heading) => heading.text())

    expect(names).toHaveLength(12)
    expect(names[0]).toBe('Janeiro')
    expect(names[11]).toBe('Dezembro')
  })

  it('names each month by its marked days', () => {
    const wrapper = mountYear()

    const labels = wrapper.findAll('[role="img"]').map((month) => month.attributes('aria-label'))

    expect(labels[4]).toBe('Maio de 2027. 1: Dia do Trabalho.')
    expect(labels[5]).toBe('Junho de 2027: nenhum dia marcado.')
  })

  it('shows the reason when the mouse is over a marked day', () => {
    const wrapper = mountYear()

    expect(wrapper.get('[title="Dia do Trabalho"]').text()).toBe('1')
  })

  it('explains the marks in a legend', () => {
    const wrapper = mountYear()

    expect(wrapper.text()).toContain('Feriado')
  })

  it('changes with the year', async () => {
    const wrapper = mountYear()

    await wrapper.setProps({ year: 2028 })

    expect(wrapper.findAll('[role="img"]')[4]!.attributes('aria-label')).toBe(
      'Maio de 2028. 1: Dia do Trabalho.',
    )
  })
})
