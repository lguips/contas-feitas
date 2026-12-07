import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, type ShallowRef } from 'vue'
import type { LocationQuery } from 'vue-router'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import { QUERY_SYNC_DELAY_MS, useQuerySync } from './useQuerySync'

const parse = (query: LocationQuery) => Number(query.n ?? 1)
const serialize = (n: number) => ({ n: String(n) })

async function setup(path = '/financiamento') {
  let state!: ShallowRef<number>
  const Host = defineComponent({
    setup() {
      state = useQuerySync(parse, serialize)
      return () => null
    },
  })
  const { router, wrapper } = await mountWithRouter(Host, path)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

  const wait = async (ms = QUERY_SYNC_DELAY_MS) => {
    await vi.advanceTimersByTimeAsync(ms)
    await flushPromises()
  }
  const url = () => router.currentRoute.value.fullPath

  return { state, router, wrapper, wait, url }
}

describe('useQuerySync', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts from the query of the opened link, without rewriting it', async () => {
    const { state, wait, url } = await setup('/financiamento?n=7&utm=x')

    await wait()

    expect(state.value).toBe(7)
    expect(url()).toBe('/financiamento?n=7&utm=x')
  })

  it('writes only the last value, once the changes pause', async () => {
    const { state, router, wait, url } = await setup()
    const replace = vi.spyOn(router, 'replace')

    state.value = 2
    await wait(QUERY_SYNC_DELAY_MS - 1)
    state.value = 3
    await wait(QUERY_SYNC_DELAY_MS - 1)

    expect(url()).toBe('/financiamento')

    await wait(1)

    expect(url()).toBe('/financiamento?n=3')
    expect(replace).toHaveBeenCalledOnce()
  })

  it('replaces the history entry instead of adding one', async () => {
    const { state, router, wait, url } = await setup()
    await router.replace('/')
    await router.push('/financiamento')

    state.value = 2
    await wait()
    router.back()
    await flushPromises()

    expect(url()).toBe('/')
  })

  it('keeps the hash', async () => {
    const { state, wait, url } = await setup('/financiamento#parcelas')

    state.value = 2
    await wait()

    expect(url()).toBe('/financiamento?n=2#parcelas')
  })

  it('writes the state back when a link to the same page drops the query', async () => {
    const { router, wait, url } = await setup('/financiamento?n=5')

    await router.push('/financiamento')
    await wait()

    expect(url()).toBe('/financiamento?n=5')
  })

  it('drops a pending write when the user leaves the page', async () => {
    const { state, router, wait, url } = await setup()

    state.value = 2
    await flushPromises()
    const leaving = router.push('/')
    await wait()
    await leaving

    expect(url()).toBe('/')
  })

  it('drops a pending write when it is disposed', async () => {
    const { state, router, wrapper, wait } = await setup()
    const replace = vi.spyOn(router, 'replace')

    state.value = 2
    await flushPromises()
    wrapper.unmount()
    await wait()

    expect(replace).not.toHaveBeenCalled()
  })
})
