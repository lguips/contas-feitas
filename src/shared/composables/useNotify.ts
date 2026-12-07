import { toast } from 'vue-sonner'

/**
 * Os avisos que aparecem sobre a tela. É o único lugar, além do layout, que conhece a biblioteca:
 * as ferramentas dizem o que aconteceu, e quem desenha o aviso é o `Toaster` do `AppShell`.
 */
export function useNotify() {
  return {
    success(message: string) {
      toast.success(message)
    },
    error(message: string) {
      toast.error(message)
    },
  }
}
