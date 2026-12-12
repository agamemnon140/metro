// Revisões documentadas aplicadas, nesta ordem, à saída do gerador.
import { applyReviewedGoldLine } from './reviewed-gold-line.mjs'
import { applyReviewedNetwork } from './reviewed-network.mjs'

export function applyReviews(network) {
  return applyReviewedNetwork(applyReviewedGoldLine(network))
}
