import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { DEFAULT_SIMULATION } from '../core/defaults'
import { validateSimulation } from '../core/validation'
import { useSimulation } from './useSimulation'

describe('useSimulation', () => {
  it('starts with a valid simulation of the reference case', () => {
    const { errors, price, sac } = useSimulation()

    expect(validateSimulation(DEFAULT_SIMULATION)).toEqual({ ok: true })
    expect(errors.value).toEqual({})
    expect(price.value.installments[0]?.paymentCents).toBe(263_852)
    expect(sac.value.installments[0]?.paymentCents).toBe(333_988)
  })

  it('recalculates both schedules when a field changes', async () => {
    const { principalCents, rate, rateUnit, months, price, sac } = useSimulation()

    principalCents.value = 100_000
    rate.value = 0.01
    rateUnit.value = 'monthly'
    months.value = 3
    await nextTick()

    expect(price.value.totalInterestCents).toBe(2_007)
    expect(sac.value.totalInterestCents).toBe(2_000)
  })

  it('converts a yearly rate by compound interest', async () => {
    const { principalCents, rate, months, price } = useSimulation()

    principalCents.value = 100_000
    rate.value = 1.01 ** 12 - 1
    months.value = 3
    await nextTick()

    expect(price.value.totalInterestCents).toBe(2_007)
  })

  it('applies the extra amortization to both schedules', async () => {
    const { extraMonthlyCents, price, sac } = useSimulation()

    extraMonthlyCents.value = 50_000
    await nextTick()

    expect(price.value.installments[0]?.extraCents).toBe(50_000)
    expect(sac.value.installments[0]?.extraCents).toBe(50_000)
  })

  it('describes the effect of the extra that the schedules applied', async () => {
    const { extraMonthlyCents, price, extraEffect } = useSimulation()
    expect(extraEffect.value).toBeNull()

    extraMonthlyCents.value = 50_000
    await nextTick()
    extraMonthlyCents.value = NaN
    await nextTick()

    expect(extraEffect.value?.extraMonthlyCents).toBe(50_000)
    expect(extraEffect.value?.price.payoffMonths).toBe(price.value.months)
  })

  it('keeps the last valid result while a field is invalid', async () => {
    const { principalCents, months, errors, price, sac } = useSimulation()
    months.value = 12
    await nextTick()

    months.value = NaN
    principalCents.value = 20_000_000
    await nextTick()

    expect(errors.value.months).toBe('Informe o prazo em meses.')
    expect(price.value.months).toBe(12)
    expect(sac.value.months).toBe(12)
    expect(sac.value.totalPaidCents - sac.value.totalInterestCents).toBe(30_000_000)
  })

  it('remembers a valid change even if the result was not read before the next one', async () => {
    const { months, price } = useSimulation()

    months.value = 24
    await nextTick()
    months.value = 0
    await nextTick()

    expect(price.value.months).toBe(24)
  })

  it('updates the result again once the field is fixed', async () => {
    const { rate, errors, price } = useSimulation()
    rate.value = -1
    await nextTick()

    rate.value = 0
    await nextTick()

    expect(errors.value).toEqual({})
    expect(price.value.totalInterestCents).toBe(0)
  })
})
