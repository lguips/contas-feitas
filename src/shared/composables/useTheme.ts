import { computed, onScopeDispose, ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'system'

// The inline script in index.html repeats this key and the rule below, so that the page does not
// flash before the app mounts. useTheme.test.ts fails if the two drift apart.
export const THEME_STORAGE_KEY = 'contas-feitas:theme'

// Storage throws when the browser blocks it (private mode, blocked cookies). The theme still works
// then, it is just not remembered.
function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

function storeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Not remembered, see above.
  }
}

/** Owns the `dark` class on `<html>`. Called once, by ThemeToggle: instances do not share state. */
export function useTheme() {
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  const mode = ref(readStoredMode())
  const systemPrefersDark = ref(media?.matches ?? false)

  const isDark = computed(() =>
    mode.value === 'system' ? systemPrefersDark.value : mode.value === 'dark',
  )

  function onSystemChange(event: MediaQueryListEvent) {
    systemPrefersDark.value = event.matches
  }
  media?.addEventListener('change', onSystemChange)
  onScopeDispose(() => media?.removeEventListener('change', onSystemChange))

  watch(mode, storeMode)
  watch(isDark, (dark) => document.documentElement.classList.toggle('dark', dark), {
    immediate: true,
  })

  return { mode, isDark }
}
