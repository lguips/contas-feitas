import { onScopeDispose, shallowRef, watch, type ShallowRef } from 'vue'
import { useRoute, useRouter, type LocationQuery, type LocationQueryRaw } from 'vue-router'

export const QUERY_SYNC_DELAY_MS = 300

/**
 * Um estado que mora também na query da rota: nasce do link aberto e volta para ele a cada troca.
 * O formato é de quem chama: `parse` nunca falha, e `serialize` só recebe o que `parse` devolveu ou
 * o que foi posto no ref. Troque o valor inteiro do ref; mudar um campo por dentro não grava.
 */
export function useQuerySync<State>(
  parse: (query: LocationQuery) => State,
  serialize: (state: State) => LocationQueryRaw,
): ShallowRef<State> {
  const route = useRoute()
  const router = useRouter()
  const path = route.path
  const state = shallowRef(parse(route.query))
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = () => clearTimeout(timer)

  function scheduleWrite() {
    cancel()
    timer = setTimeout(() => {
      // `replace`: o botão voltar sai da página, em vez de desfazer a digitação.
      router.replace({ query: serialize(state.value), hash: route.hash })
    }, QUERY_SYNC_DELAY_MS)
  }

  watch(state, scheduleWrite)

  // O item do menu da própria página leva para o endereço sem query: o estado volta para a URL.
  watch(
    () => route.query,
    (query) => {
      if (route.path === path && Object.keys(query).length === 0) scheduleWrite()
    },
  )

  // Uma gravação pendente cancelaria a navegação que está começando, ou escreveria na outra página.
  const removeGuard = router.beforeEach((to) => {
    if (to.path !== path) cancel()
  })

  onScopeDispose(() => {
    cancel()
    removeGuard()
  })

  return state
}
