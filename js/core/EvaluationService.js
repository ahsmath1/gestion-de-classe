/** Règles pures du moteur d’évaluation; aucune dépendance à l’interface ni au stockage. */
export class EvaluationService {
  static parseScore(value) {
    if (value == null || String(value).trim() === '') return null;
    const score = Number(String(value).trim().replace(',', '.'));
    return Number.isFinite(score) ? score : NaN;
  }
  static validateScore(value, maxScore = 20) {
    const score = this.parseScore(value);
    return score === null ? { valid: true, empty: true, score: null } :
      Number.isFinite(score) && score >= 0 && score <= maxScore
        ? { valid: true, empty: false, score }
        : { valid: false, empty: false, score };
  }
  static normalize(score, maxScore = 20) {
    return Number.isFinite(score) && Number.isFinite(maxScore) && maxScore > 0
      ? score / maxScore * 20 : null;
  }
  static average(items, { requireAll = false } = {}) {
    const numeric = items.filter(x => Number.isFinite(x.score) && Number(x.coefficient) > 0);
    const denominator = numeric.reduce((s, x) => s + Number(x.coefficient || 1), 0);
    const value = denominator ? numeric.reduce((s, x) => s + x.score * Number(x.coefficient || 1), 0) / denominator : null;
    const blocked = items.some(x => x.status && !Number.isFinite(x.score));
    const complete = items.length > 0 && numeric.length === items.length && !blocked;
    return { value, state: value === null ? 'NOT_CALCULABLE' : complete && !requireAll ? 'FINAL' : complete ? 'FINAL' : 'PROVISIONAL', entered: numeric.length, total: items.length, blocked };
  }
  static percentageWeightsValid(evaluations, tolerance = 0.001) {
    return [1, 2].every(semester => {
      const list = evaluations.filter(e => e.semester === semester && e.includedInAverage !== false);
      return list.length > 0 && Math.abs(list.reduce((s, e) => s + Number(e.coefficient || 0), 0) - 100) <= tolerance;
    });
  }
}
