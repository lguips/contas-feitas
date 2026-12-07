import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { mountWithRouter } from '@/shared/testing/mountWithRouter'
import ShareButton from './ShareButton.vue'

const notify = vi.hoisted(() => ({
  success: vi.fn<(message: string) => void>(),
  error: vi.fn<(message: string) => void>(),
}))
vi.mock('@/shared/composables/useNotify', () => ({ useNotify: () => notify }))

async function clickShare() {
  const Page = () => h(ShareButton, { query: { valor: '100000', prazo: '12' } })
  const { wrapper } = await mountWithRouter(Page, '/financiamento?valor=1')

  await wrapper.get('button').trigger('click')
  await flushPromises()

  return wrapper
}

describe('ShareButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('copies the full address of the simulation it receives, and says so', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    await clickShare()

    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/financiamento?valor=100000&prazo=12`,
    )
    expect(notify.success).toHaveBeenCalledWith('Link copiado')
    expect(notify.error).not.toHaveBeenCalled()
  })

  it.each([
    ['the browser refuses', { clipboard: { writeText: () => Promise.reject(new Error('no')) } }],
    ['there is no clipboard', {}],
  ])('tells the person to copy the address by hand when %s', async (_, navigator) => {
    vi.stubGlobal('navigator', navigator)

    await clickShare()

    expect(notify.error).toHaveBeenCalledWith(
      'Não foi possível copiar. Copie o endereço da barra do navegador.',
    )
    expect(notify.success).not.toHaveBeenCalled()
  })
})
