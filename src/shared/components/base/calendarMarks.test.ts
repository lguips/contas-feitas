import { describe, expect, it } from 'vitest'
import { dayClasses, miniDayClasses } from './calendarMarks'

const classes = (text: string) => text.split(' ')

describe('calendar marks', () => {
  it.each([dayClasses.bind(null), miniDayClasses])(
    'lets vacation win over holiday, in whatever order they come',
    (build) => {
      const mixed = classes(build(['vacation', 'holiday'], false))

      expect(mixed).toContain('bg-primary')
      expect(mixed).not.toContain('bg-sac-soft')
      expect(build(['holiday', 'vacation'], false)).toBe(mixed.join(' '))
    },
  )

  it('draws on a neighbour month only what tells the story of the vacation', () => {
    const outside = classes(dayClasses(['off', 'holiday', 'payment'], true))

    expect(outside).toContain('border-primary')
    expect(outside).not.toContain('bg-grid')
    expect(outside).not.toContain('bg-sac-soft')
  })
})
