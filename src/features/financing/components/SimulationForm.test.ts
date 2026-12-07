import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { useSimulation } from '../composables/useSimulation'
import SimulationForm from './SimulationForm.vue'

// The form wired to the real state, as the page does it.
const Host = defineComponent({
  components: { SimulationForm },
  setup: () => useSimulation(),
  template: `
    <SimulationForm
      v-model:principal-cents="principalCents"
      v-model:rate="rate"
      v-model:rate-unit="rateUnit"
      v-model:months="months"
      :errors="errors"
    />
    <output>{{ price.installments[0].paymentCents }}</output>
  `,
})

function mountForm() {
  const wrapper = mount(Host)

  const field = (label: string) => {
    const id = wrapper
      .findAll('label')
      .find((candidate) => candidate.text() === label)!
      .attributes('for')

    return wrapper.get<HTMLInputElement>(`#${id}`)
  }

  const description = (label: string) => {
    const id = field(label).attributes('aria-describedby')

    return id ? wrapper.get(`#${id}`).text() : undefined
  }

  const payment = () => Number(wrapper.get('output').text())

  return { wrapper, field, description, payment }
}

const PRINCIPAL = 'Valor financiado'
const RATE = 'Taxa de juros (%)'
const TERM = 'Prazo (meses)'

describe('SimulationForm', () => {
  it('opens with the default simulation filled in', () => {
    const { field, description, payment } = mountForm()

    expect(field(PRINCIPAL).element.value.replace(/\s/g, ' ')).toBe('R$ 300.000,00')
    expect(field(RATE).element.value).toBe('10,5')
    expect(field(TERM).element.value).toBe('360')
    expect(field(TERM).attributes('inputmode')).toBe('numeric')
    expect(description(TERM)).toBe('= 30 anos')
    expect(payment()).toBe(263_852)
  })

  it('recalculates on each keystroke', async () => {
    const { field, description, payment } = mountForm()

    await field(PRINCIPAL).setValue('1.000,00')
    await field(RATE).setValue('0')
    await field(TERM).setValue('4')

    expect(payment()).toBe(25_000)
    expect(description(TERM)).toBeUndefined()
  })

  it('applies the chosen rate unit', async () => {
    const { wrapper, field, payment } = mountForm()
    await field(PRINCIPAL).setValue('1.000,00')
    await field(RATE).setValue('1')
    await field(TERM).setValue('3')

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'a.m.')!
      .trigger('click')

    expect(payment()).toBe(34_002)
  })

  it.each([
    [PRINCIPAL, '10', /O valor financiado precisa ficar entre/],
    [RATE, '900', /A taxa precisa ficar entre/],
    [TERM, '421', /de 1 a 420 meses/],
    [TERM, '', /Informe o prazo em meses/],
    [TERM, '12,5', /meses inteiros/],
  ])('explains %s = %j on the field and keeps the last result', async (label, value, message) => {
    const { field, description, payment } = mountForm()

    await field(label).setValue(value)

    expect(field(label).attributes('aria-invalid')).toBe('true')
    expect(description(label)).toMatch(message)
    expect(payment()).toBe(263_852)
  })
})
