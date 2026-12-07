import { TAX_TABLES_2026 } from './2026'
import type { TaxTables } from './types'

/** Do ano mais novo para o mais antigo. */
const TAX_TABLES: readonly TaxTables[] = [TAX_TABLES_2026]

export interface TaxTablesSelection {
  readonly tables: TaxTables
  /** O ano pedido ainda não tem tabela: a tela precisa avisar de que ano são os valores. */
  readonly isFromEarlierYear: boolean
}

/**
 * Tabelas do ano do pagamento. Um ano ainda sem tabela (janeiro, antes da portaria) usa a mais
 * recente. Um ano anterior à primeira tabela dá `RangeError`: aplicar uma tabela futura a um
 * pagamento passado daria um valor errado sem aviso.
 */
export function taxTablesFor(year: number): TaxTablesSelection {
  const tables = TAX_TABLES.find((candidate) => candidate.year <= year)

  if (!Number.isInteger(year) || !tables) {
    throw new RangeError(`there is no tax table for the year ${year}`)
  }

  return { tables, isFromEarlierYear: tables.year < year }
}
