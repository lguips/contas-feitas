import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { QUERY_SYNC_DELAY_MS } from '@/shared/composables/useQuerySync'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import { DEFAULT_SIMULATION } from '../core/defaults'
import { validateSimulation } from '../core/validation'
import { useSimulation } from './useSimulation'

async function setupSimulation(path = '/financiamento') {
  let simulation!: ReturnType<typeof useSimulation>
  const Host = defineComponent({
    setup() {
      simulation = useSimulation()
      return () => null
    },
  })
  const { router } = await mountWithRouter(Host, path)

  return { ...simulation, router }
}

describe('useSimulation', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with a valid simulation of the reference case', async () => {
    const { errors, price, sac } = await setupSimulation()

    expect(validateSimulation(DEFAULT_SIMULATION)).toEqual({ ok: true })
    expect(errors.value).toEqual({})
    expect(price.value.installments[0]?.paymentCents).toBe(263_852)
    expect(sac.value.installments[0]?.paymentCents).toBe(333_988)
  })

  it('recalculates both schedules when a field changes', async () => {
    const { principalCents, rate, rateUnit, months, price, sac } = await setupSimulation()

    principalCents.value = 100_000
    rate.value = 0.01
    rateUnit.value = 'monthly'
    months.value = 3
    await nextTick()

    expect(price.value.totalInterestCents).toBe(2_007)
    expect(sac.value.totalInterestCents).toBe(2_000)
  })

  it('converts a yearly rate by compound interest', async () => {
    const { principalCents, rate, months, price } = await setupSimulation()

    principalCents.value = 100_000
    rate.value = 1.01 ** 12 - 1
    months.value = 3
    await nextTick()

    expect(price.value.totalInterestCents).toBe(2_007)
  })

  it('applies the extra amortization to both schedules', async () => {
    const { extraMonthlyCents, price, sac } = await setupSimulation()

    extraMonthlyCents.value = 50_000
    await nextTick()

    expect(price.value.installments[0]?.extraCents).toBe(50_000)
    expect(sac.value.installments[0]?.extraCents).toBe(50_000)
  })

  it('describes the effect of the extra that the schedules applied', async () => {
    const { extraMonthlyCents, price, extraEffect } = await setupSimulation()
    expect(extraEffect.value).toBeNull()

    extraMonthlyCents.value = 50_000
    await nextTick()
    extraMonthlyCents.value = NaN
    await nextTick()

    expect(extraEffect.value?.extraMonthlyCents).toBe(50_000)
    expect(extraEffect.value?.price.payoffMonths).toBe(price.value.months)
  })

  it('keeps the last valid result while a field is invalid', async () => {
    const { principalCents, months, errors, price, sac } = await setupSimulation()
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
    const { months, price } = await setupSimulation()

    months.value = 24
    await nextTick()
    months.value = 0
    await nextTick()

    expect(price.value.months).toBe(24)
  })

  it('updates the result again once the field is fixed', async () => {
    const { rate, errors, price } = await setupSimulation()
    rate.value = -1
    await nextTick()

    rate.value = 0
    await nextTick()

    expect(errors.value).toEqual({})
    expect(price.value.totalInterestCents).toBe(0)
  })

  it('starts from the simulation in the link', async () => {
    const { principalCents, rate, rateUnit, months, extraMonthlyCents, price } =
      await setupSimulation('/financiamento?valor=1000&taxa=1&unidade=am&prazo=3&extra=0')

    expect(principalCents.value).toBe(100_000)
    expect(rate.value).toBe(0.01)
    expect(rateUnit.value).toBe('monthly')
    expect(months.value).toBe(3)
    expect(extraMonthlyCents.value).toBe(0)
    expect(price.value.totalInterestCents).toBe(2_007)
  })

  it('writes the last valid simulation to the URL', async () => {
    const { principalCents, months, router } = await setupSimulation()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    principalCents.value = 20_000_000
    await nextTick()
    months.value = NaN
    await vi.advanceTimersByTimeAsync(QUERY_SYNC_DELAY_MS)
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({
      valor: '200000',
      taxa: '10.5',
      unidade: 'aa',
      prazo: '360',
      extra: '0',
    })
  })

  it('offers the last valid simulation to share, without waiting for the URL', async () => {
    const { principalCents, months, shareQuery, router } = await setupSimulation()

    principalCents.value = 20_000_000
    await nextTick()
    months.value = NaN
    await nextTick()

    expect(shareQuery.value).toMatchObject({ valor: '200000', prazo: '360' })
    expect(router.currentRoute.value.query).toEqual({})
  })
})
