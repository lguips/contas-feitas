import { createPinia, setActivePinia, storeToRefs } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_PROFILE } from '../core/worker-profile'
import { useWorkerProfileStore } from './workerProfile'

describe('useWorkerProfileStore', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('starts with the default profile', () => {
    expect(useWorkerProfileStore().profile).toEqual(DEFAULT_PROFILE)
  })

  it('changes only the fields it receives', () => {
    const store = useWorkerProfileStore()

    store.update({ salaryCents: 720_000, dependents: 2 })

    expect(store.profile).toEqual({ ...DEFAULT_PROFILE, salaryCents: 720_000, dependents: 2 })
  })

  it('keeps the days off', () => {
    const store = useWorkerProfileStore()
    const workWeek = { paidRestDays: [1], otherDaysOff: [] } as const

    store.update({ workWeek })

    expect(store.profile.workWeek).toEqual(workWeek)
  })

  it('ignores an invalid field and applies the valid ones', () => {
    const store = useWorkerProfileStore()

    store.update({ salaryCents: NaN, averageExtrasCents: 30_000, dependents: 21 })
    store.update({ workWeek: { paidRestDays: [], otherDaysOff: [] } })

    expect(store.profile).toEqual({ ...DEFAULT_PROFILE, averageExtrasCents: 30_000 })
  })

  it('is reactive for whoever reads it', () => {
    const store = useWorkerProfileStore()
    const { profile } = storeToRefs(store)

    store.update({ salaryCents: 300_000 })

    expect(profile.value.salaryCents).toBe(300_000)
  })

  it('forgets the profile when the app is loaded again', () => {
    useWorkerProfileStore().update({ salaryCents: 300_000 })

    setActivePinia(createPinia())

    expect(useWorkerProfileStore().profile).toEqual(DEFAULT_PROFILE)
  })
})
