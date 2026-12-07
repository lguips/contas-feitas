/**
 * O que não muda de uma página para a outra: quanto a pessoa ganha e em que dias descansa.
 */
import { DEFAULT_WORK_WEEK } from './vacation-rules'
import type { VacationState } from './validation'

export type WorkerProfile = Pick<
  VacationState,
  'salaryCents' | 'averageExtrasCents' | 'dependents' | 'workWeek'
>

export const DEFAULT_PROFILE: WorkerProfile = {
  salaryCents: 500_000,
  averageExtrasCents: 0,
  dependents: 0,
  workWeek: DEFAULT_WORK_WEEK,
}
