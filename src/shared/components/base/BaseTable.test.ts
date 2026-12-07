import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseTable from './BaseTable.vue'

const mountTable = () =>
  mount(BaseTable, {
    props: {
      label: 'Parcelas',
      columns: [
        { key: 'month', label: 'Mês' },
        { key: 'payment', label: 'Parcela' },
      ],
      rows: [
        { month: '1', payment: '340,02' },
        { month: '2', payment: '340,03' },
      ],
    },
  })

// Contract only: these tests must keep passing if the underlying library is replaced.
describe('BaseTable', () => {
  it('is a named table with one column header per column', () => {
    const wrapper = mountTable()

    expect(wrapper.get('table caption').text()).toBe('Parcelas')
    expect(wrapper.findAll('th[scope="col"]').map((cell) => cell.text())).toEqual([
      'Mês',
      'Parcela',
    ])
  })

  it('writes one row per item, named by the first column', () => {
    const wrapper = mountTable()

    const rows = wrapper
      .findAll('tbody tr')
      .map((row) => [row.get('th[scope="row"]').text(), row.get('td').text()])

    expect(rows).toEqual([
      ['1', '340,02'],
      ['2', '340,03'],
    ])
  })

  it('scrolls in a named area that the keyboard can reach', () => {
    const wrapper = mountTable()

    const area = wrapper.get('[role="region"]')

    expect(area.attributes('aria-label')).toBe('Parcelas')
    expect(area.attributes('tabindex')).toBe('0')
  })
})
