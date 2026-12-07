import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { validateProfile } from '../core/validation'
import { DEFAULT_PROFILE, type WorkerProfile } from '../core/worker-profile'

/**
 * Salário, dependentes e folgas, mantidos na troca de página. Fica só na memória: dado de salário
 * não vai para o `localStorage`.
 */
export const useWorkerProfileStore = defineStore('workerProfile', () => {
  const profile = shallowRef(DEFAULT_PROFILE)

  /**
   * Aplica um campo por vez e ignora o inválido: o perfil serve de ponto de partida para outra
   * página, então precisa estar sempre válido.
   */
  function update(changes: Partial<WorkerProfile>) {
    for (const [field, value] of Object.entries(changes)) {
      const changed = { ...profile.value, [field]: value }

      if (validateProfile(changed).ok) profile.value = changed
    }
  }

  return { profile, update }
})
