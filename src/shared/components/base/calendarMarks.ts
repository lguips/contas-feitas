// How each kind of day looks, in one place so the month, the year and the legend agree. Colors and
// shapes come from the approved mockup.
import type { DayKind } from '@/shared/core/calendar'
import { cn } from '@/shared/lib/utils'

interface KindStyle {
  /** Day of the single month. */
  day: string
  /** Day of a small month in the year view. */
  mini: string
  swatch: string
  /** When the legend of the year view needs another shape. */
  miniSwatch?: string
  /** Also drawn on the days of the neighbour months that fill the single month. */
  outsideToo?: boolean
}

// The order is the priority: when two kinds of a day set the same property, the later one wins.
const STYLES: Record<DayKind, KindStyle> = {
  off: {
    day: 'bg-grid text-muted-foreground',
    mini: 'text-muted-foreground',
    swatch: 'border border-border bg-grid',
  },
  rest: {
    day: 'bg-accent font-semibold text-accent-foreground inset-ring inset-ring-primary',
    mini: 'bg-accent font-semibold text-accent-foreground inset-ring inset-ring-primary',
    swatch: 'border border-primary bg-accent',
  },
  optional: {
    day: 'border-dashed border-sac-foreground',
    mini: 'border border-dashed border-sac-foreground',
    swatch: 'border border-dashed border-sac-foreground',
  },
  blocked: {
    day: 'text-muted-foreground line-through decoration-destructive decoration-2',
    mini: 'line-through decoration-destructive',
    swatch: 'line-through decoration-destructive decoration-2',
  },
  holiday: {
    day: 'bg-sac-soft font-bold text-sac-foreground',
    mini: 'rounded-full bg-sac-soft font-bold text-sac-foreground',
    swatch: 'border border-sac-foreground bg-sac-soft',
    miniSwatch: 'rounded-full',
  },
  payment: {
    day: 'border-2 border-solid border-primary font-bold text-foreground',
    mini: 'border-2 border-primary',
    swatch: 'border-2 border-primary',
    outsideToo: true,
  },
  return: {
    day: 'border-2 border-dashed border-primary font-bold text-foreground',
    mini: 'border-2 border-dashed border-primary',
    swatch: 'border-2 border-dashed border-primary',
    outsideToo: true,
  },
  vacation: {
    day: 'border-transparent bg-primary font-bold text-primary-foreground',
    mini: 'rounded-[5px] border-transparent bg-primary font-bold text-primary-foreground',
    swatch: 'bg-primary',
    outsideToo: true,
  },
}

const inPriorityOrder = (kinds: readonly DayKind[]) =>
  (Object.keys(STYLES) as DayKind[]).filter((kind) => kinds.includes(kind))

export function dayClasses(kinds: readonly DayKind[], outside: boolean): string {
  const drawn = inPriorityOrder(kinds).filter((kind) => !outside || STYLES[kind].outsideToo)

  return cn(
    'flex h-11 w-full flex-col items-center justify-center rounded-[9px] border border-transparent text-sm leading-tight',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    // The picked day keeps its marks and gets a ring around them.
    'data-[selected]:ring-2 data-[selected]:ring-foreground',
    'data-[disabled]:cursor-default data-[disabled]:opacity-40',
    outside && 'text-muted-foreground',
    ...drawn.map((kind) => STYLES[kind].day),
  )
}

export function miniDayClasses(kinds: readonly DayKind[]): string {
  return cn(
    'grid h-5.5 place-items-center rounded-[5px]',
    ...inPriorityOrder(kinds).map((kind) => STYLES[kind].mini),
  )
}

export function swatchClasses(kind: DayKind, mini: boolean): string {
  return cn('rounded-[4px]', STYLES[kind].swatch, mini && STYLES[kind].miniSwatch)
}
