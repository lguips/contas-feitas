import type { ToolRoute } from './routes'

/** Section of the tools without `meta.group`. The menu also puts the Home page in it. */
export const DEFAULT_GROUP = 'Ferramentas'

export interface ToolGroup {
  title: string
  tools: ToolRoute[]
}

// The default section comes first, even when empty; the others follow the order of the routes.
export function groupTools(tools: ToolRoute[]): ToolGroup[] {
  const groups = new Map<string, ToolRoute[]>([[DEFAULT_GROUP, []]])

  for (const tool of tools) {
    const title = tool.meta.group ?? DEFAULT_GROUP
    groups.set(title, [...(groups.get(title) ?? []), tool])
  }

  return Array.from(groups, ([title, grouped]) => ({ title, tools: grouped }))
}
