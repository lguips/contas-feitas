import { vi } from 'vitest'

// Runs before every test file (vitest.config.ts). jsdom has no canvas, so no chart can be drawn:
// what a test can check is the data and the options handed to the chart.
vi.mock('vue-chartjs', () => ({
  Line: { name: 'Line', props: ['data', 'options'], template: '<canvas role="img" />' },
}))
