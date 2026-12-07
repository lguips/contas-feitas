import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { ExtraEffect } from '../core/extra'
import ExtraAmortization from './ExtraAmortization.vue'

const effect: ExtraEffect = {
  extraMonthlyCents: 50_000,
  price: { interestCents: 34_533_512, months: 167, payoffMonths: 193 },
  sac: { interestCents: 537, months: 1, payoffMonths: 2 },
}

function mountPanel(props: ExtraEffect = effect) {
  const wrapper = mount(ExtraAmortization, { props: { effect: props } })
  /** The text with normal spaces: formatBRL uses a non-breaking one after "R$". */
  const text = () => wrapper.text().replace(/\s+/g, ' ')

  return { wrapper, text }
}

describe('ExtraAmortization', () => {
  it('is a region named after the monthly extra', () => {
    const { wrapper } = mountPanel()

    const titleId = wrapper.get('[role="region"]').attributes('aria-labelledby')

    expect(wrapper.get(`#${titleId}`).text().replace(/\s+/g, ' ')).toBe(
      'Com R$ 500,00 extras por mês',
    )
  })

  it('shows what each system saves in months and interest', () => {
    const { text } = mountPanel()

    expect(text()).toContain(
      'Price167 meses a menosquita em 16 anos e 1 mês · economiza R$ 345.335,12 em juros',
    )
    expect(text()).toContain('SAC1 mês a menosquita em 2 meses · economiza R$ 5,37 em juros')
  })

  it('does not claim savings that did not happen', () => {
    const nothing = { interestCents: 0, months: 0, payoffMonths: 1 }

    const { text } = mountPanel({ extraMonthlyCents: 100, price: nothing, sac: nothing })

    expect(text()).toContain('PriceMesmo prazoquita em 1 mês · os juros não mudam')
    expect(text()).not.toContain('economiza')
  })

  it('follows a new effect', async () => {
    const { wrapper, text } = mountPanel()

    await wrapper.setProps({ effect: { ...effect, extraMonthlyCents: 100_000 } })

    expect(text()).toContain('Com R$ 1.000,00 extras por mês')
  })
})
