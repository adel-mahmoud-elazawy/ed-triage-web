/**
 * Probability of level 1 or 2 at or above which the result panel shows an
 * extra caution when the predicted level is 3 to 5. Adjust to local policy.
 */
export const HIGH_ACUITY_NOTICE_THRESHOLD = 0.2;

/** Below this top-class probability the panel notes that the estimate is uncertain. */
export const LOW_CONFIDENCE_THRESHOLD = 0.5;

export function formatPercent(p: number): string {
  const v = p * 100;
  if (v > 0 && v < 1) return '<1%';
  return `${Math.round(v)}%`;
}

export function titleCase(s: string): string {
  return s
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}
