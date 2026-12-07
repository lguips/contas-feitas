import { describe, expect, it, vi } from 'vitest'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import NotFoundView from './NotFoundView.vue'

describe('NotFoundView', () => {
  it('offers a way back to the home page', async () => {
    const { router, wrapper } = await mountWithRouter(NotFoundView, '/qualquer-coisa')

    await wrapper.get('a').trigger('click')

    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('home'))
  })
})
