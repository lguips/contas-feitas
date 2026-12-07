import type { Linter } from 'eslint'
import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// To allow more languages other than `ts` in `.vue` files, uncomment the following lines:
// import { configureVueProject } from '@vue/eslint-config-typescript'
// configureVueProject({ scriptLangs: ['ts', 'tsx'] })
// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup

// Architecture boundaries.
// In flat config, when two blocks match a file, the last one replaces the rule options
// instead of merging them. So each block below lists everything that is forbidden there.
const noVueInCore = {
  regex: '^(vue|vue-router|@vue/[^/]+)(/|$)|\\.vue$',
  message: 'core/ is pure TypeScript: it never imports Vue.',
}
const noUiLibraries = {
  regex: '(^|/)shared/components/ui(/|$)|^(reka-ui|@lucide/vue|vue-sonner)(/|$)',
  message: 'Use the Base* components, @/shared/icons or useNotify.',
}
const otherFeatureMessage =
  'A feature never imports another one: use relative paths inside it and @/shared for the rest.'
const noFeatureAlias = { regex: '^@/features(/|$)', message: otherFeatureMessage }
// A relative path that climbs this many levels leaves the feature folder.
const noLeavingFeature = (levels: number) => ({
  regex: `^${'\\.\\./'.repeat(levels)}`,
  message: otherFeatureMessage,
})

const inFeatureRoot = [noUiLibraries, noFeatureAlias, noLeavingFeature(1)]
const inFeatureSubfolder = [noUiLibraries, noFeatureAlias, noLeavingFeature(2)]

function restrictImports(files: string[], patterns: { regex: string; message: string }[]) {
  const rules: Linter.RulesRecord = { 'no-restricted-imports': ['error', { patterns }] }
  return { files, rules }
}

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/*.test.ts'],
  },

  {
    // shadcn-vue generates single-word components (Button.vue, Card.vue) and, in the calendar,
    // an `any` in a slot type. The generated files are not edited.
    name: 'app/generated-ui',
    files: ['src/shared/components/ui/**'],
    rules: {
      'vue/multi-word-component-names': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  restrictImports(['src/views/**'], [noUiLibraries]),
  restrictImports(['src/features/*/*'], inFeatureRoot),
  restrictImports(['src/features/*/*/**/*'], inFeatureSubfolder),
  restrictImports(['src/**/core/**'], [noVueInCore]),
  restrictImports(['src/features/*/core/**'], [noVueInCore, ...inFeatureSubfolder]),

  {
    // A second rule (the TypeScript version of the same one), so it adds to the blocks above.
    name: 'app/charts-only-in-chart-files',
    files: ['src/**'],
    ignores: ['**/*Chart.vue', '**/useChartTheme.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(chart\\.js|vue-chartjs)(/|$)',
              message: 'Chart.js is only used in *Chart.vue and useChartTheme.ts.',
            },
          ],
        },
      ],
    },
  },

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  skipFormatting,
)
