<script setup lang="ts" generic="K extends string">
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'

interface Props {
  /** Accessible name of the table and of the area that scrolls it. */
  label: string
  /** The first column names its row: its values must not repeat. */
  columns: readonly { key: K; label: string; strong?: boolean }[]
  /** Cells already written as text. */
  rows: readonly Record<K, string>[]
}

const { label, columns, rows } = defineProps<Props>()

const cellClass = 'border-b border-grid px-2.5 py-2 text-right'
</script>

<template>
  <!--
    This box scrolls both ways, so the header can stick to it. It takes focus so that the keyboard
    can scroll it too. The library's own box is told to stay out of the way.
  -->
  <div
    role="region"
    :aria-label="label"
    tabindex="0"
    class="max-h-[28rem] overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring *:data-[slot=table-container]:overflow-visible"
  >
    <!-- Separate borders: a collapsed border would not move with the sticky header. -->
    <Table class="min-w-[32rem] border-separate border-spacing-0 text-[13px]">
      <TableCaption class="sr-only">{{ label }}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead
            v-for="column in columns"
            :key="column.key"
            scope="col"
            class="sticky top-0 border-b border-border bg-card px-2.5 text-right text-muted-foreground first:text-left"
          >
            {{ column.label }}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in rows" :key="row[columns[0]!.key]">
          <template v-for="(column, index) in columns" :key="column.key">
            <TableHead
              v-if="index === 0"
              scope="row"
              :class="[cellClass, 'h-auto text-left font-normal text-muted-foreground']"
            >
              {{ row[column.key] }}
            </TableHead>
            <TableCell v-else :class="[cellClass, column.strong && 'font-semibold']">
              {{ row[column.key] }}
            </TableCell>
          </template>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
