import type { Operator } from '@/types/network'

export const OPERATOR_META: Record<Operator, { label: string; order: number }> = {
  metro: { label: 'Metrô', order: 0 },
  viaquatro: { label: 'ViaQuatro', order: 1 },
  viamobilidade: { label: 'ViaMobilidade', order: 2 },
  linhauni: { label: 'LinhaUni', order: 3 },
  tic: { label: 'TIC Trens', order: 4 },
  trivia: { label: 'Trivia Trens', order: 5 },
  cptm: { label: 'CPTM', order: 6 },
  outro: { label: 'Outros', order: 7 },
}
