// Obras fora da rede de trilhos de SP (Rodoanel e grandes obras de transporte
// do país). Os dados ficam em src/data/works.json; formato e regras em
// docs/obras.md.
import data from '@/data/works.json'
import type { WorkKind, WorkStatus, WorksData } from '@/types/works'

export const works = data as WorksData

export const WORK_STATUS: Record<WorkStatus, { label: string; className: string }> = {
  projeto: { label: 'Em projeto', className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200' },
  contratada: { label: 'Contratada', className: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200' },
  obra: { label: 'Em obra', className: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' },
  parada: { label: 'Parada', className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' },
  concluida: { label: 'Concluída', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' },
}

export const WORK_KIND: Record<WorkKind, string> = {
  rodovia: 'Rodovia',
  ferrovia: 'Ferrovia',
  ponte: 'Ponte',
  tunel: 'Túnel',
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "2026-12-11" -> "11/12/2026"; "2026-07" -> "jul/2026". */
export function formatWhen(date: string): string {
  const [year, month, day] = date.split('-')
  if (day) return `${day}/${month}/${year}`
  return month ? `${MONTHS[Number(month) - 1]}/${year}` : year
}
