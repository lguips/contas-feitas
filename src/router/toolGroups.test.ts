import { describe, expect, it } from 'vitest'
import type { ToolRoute } from './routes'
import { groupTools } from './toolGroups'

function tool(name: string, group?: string) {
  return { name, meta: { group } } as ToolRoute
}

const summarize = (tools: ToolRoute[]) =>
  groupTools(tools).map((group) => [group.title, group.tools.map((item) => item.name)])

describe('groupTools', () => {
  it('puts the tools without a group first, in the default section', () => {
    const tools = [tool('vacation', 'Férias e 13º'), tool('financing')]

    expect(summarize(tools)).toEqual([
      ['Ferramentas', ['financing']],
      ['Férias e 13º', ['vacation']],
    ])
  })

  it('keeps the order of the routes, between sections and inside them', () => {
    const tools = [tool('vacation', 'Férias'), tool('salary', 'Emprego'), tool('planner', 'Férias')]

    expect(summarize(tools)).toEqual([
      ['Ferramentas', []],
      ['Férias', ['vacation', 'planner']],
      ['Emprego', ['salary']],
    ])
  })
})
