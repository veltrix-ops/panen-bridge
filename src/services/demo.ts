import type { DemoSummaryDto } from '../../shared/dto'
import { apiFetch } from '../lib/http'

/**
 * Service layer data demo (Fase 3).
 * Halaman dashboard wajib memakai service ini — bukan fetch tersebar atau angka hard-coded.
 */
export const demoService = {
  summary(): Promise<{ data: DemoSummaryDto }> {
    return apiFetch<{ data: DemoSummaryDto }>('/demo/summary')
  },
}

export type { DemoSummaryDto }
