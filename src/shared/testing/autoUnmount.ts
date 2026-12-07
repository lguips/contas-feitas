import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach } from 'vitest'

// Runs before every test file (vitest.config.ts). A component left mounted keeps its timers, and
// one that fires after jsdom is gone fails the run: the debounced URL write did it on CI.
enableAutoUnmount(afterEach)
