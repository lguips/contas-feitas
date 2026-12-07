import { toolRoutes, type ToolRoute } from '@/router/routes'

/**
 * No real tool has a group yet: this adds a fake one to the list the menu and the Home page
 * read. Call the returned function to remove it.
 */
export function addGroupedTool() {
  const tool = {
    path: '/ferias',
    name: 'vacation',
    component: { template: '<div />' },
    meta: {
      title: 'Férias',
      description: 'Quanto e quando você recebe.',
      icon: { template: '<svg />' },
      group: 'Férias e 13º',
    },
  } as unknown as ToolRoute
  toolRoutes.push(tool)

  return () => {
    toolRoutes.splice(toolRoutes.indexOf(tool), 1)
  }
}
