<script setup lang="ts">
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import BaseButton from '@/shared/components/base/BaseButton.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { LinkIcon } from '@/shared/icons'

interface Props {
  query: LocationQueryRaw
  label?: string
}

const { query, label = 'Copiar link' } = defineProps<Props>()

const route = useRoute()
const router = useRouter()
const notify = useNotify()

async function copyLink() {
  // Built from the state of the page, not read from the address bar: the bar lags behind the typing,
  // and has no query until the first change.
  const { href } = router.resolve({ path: route.path, query })

  try {
    // `clipboard` does not exist outside HTTPS and localhost, and the browser may refuse the write.
    await navigator.clipboard.writeText(new URL(href, window.location.origin).href)
    notify.success('Link copiado')
  } catch {
    notify.error('Não foi possível copiar. Copie o endereço da barra do navegador.')
  }
}
</script>

<template>
  <BaseButton @click="copyLink">
    <LinkIcon aria-hidden="true" />
    {{ label }}
  </BaseButton>
</template>
