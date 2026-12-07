import {
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { computed, onScopeDispose, shallowRef } from 'vue'

// Only what the line and stacked bar charts draw, so the rest of Chart.js stays out of the bundle.
// The `Line` and `Bar` components of vue-chartjs register their own controllers.
Chart.register(BarElement, CategoryScale, Legend, LinearScale, LineElement, PointElement, Tooltip)

// A canvas does not understand `var(--primary)`: the chart needs the value behind each token.
function readColors() {
  const styles = window.getComputedStyle(document.documentElement)
  const token = (name: string) => styles.getPropertyValue(name).trim()

  return {
    price: token('--primary'),
    sac: token('--chart-sac'),
    interest: token('--chart-interest'),
    grid: token('--grid'),
    text: token('--muted-foreground'),
    foreground: token('--foreground'),
    surface: token('--card'),
    border: token('--border'),
    font: token('--font-text'),
  }
}

/** Colors and base options of the charts, following the theme in use. */
export function useChartTheme() {
  const colors = shallowRef(readColors())

  // The theme is the `dark` class on `<html>` (useTheme). Watching the class itself works whoever
  // changes it: the toggle, the system preference or the script in index.html.
  const observer = new MutationObserver(() => (colors.value = readColors()))
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  onScopeDispose(() => observer.disconnect())

  // Valid for both chart types: each chart adds only what is its own.
  const baseOptions = computed(() => {
    const { grid, text, foreground, surface, border, font } = colors.value
    const ticks = { color: text, font: { family: font } }

    return {
      responsive: true,
      // The height comes from the element around the canvas.
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { grid: { display: false }, border: { color: border }, ticks },
        y: { grid: { color: grid }, border: { display: false }, ticks },
      },
      plugins: {
        legend: { labels: { color: text, font: { family: font } } },
        tooltip: {
          backgroundColor: surface,
          borderColor: border,
          borderWidth: 1,
          boxPadding: 4,
          titleColor: foreground,
          bodyColor: foreground,
          titleFont: { family: font },
          bodyFont: { family: font },
        },
      },
    } satisfies ChartOptions<'line'> & ChartOptions<'bar'>
  })

  return { colors: computed(() => colors.value), baseOptions }
}
