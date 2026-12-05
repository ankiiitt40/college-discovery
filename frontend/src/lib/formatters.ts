/**
 * Centralized Admission Cycle, Currency, Percentile & Missing-Data Formatters
 * Ensures consistent data presentation across all public, student, and admin views.
 */

export const CURRENT_ADMISSION_YEAR = 2026;
export const CURRENT_ADMISSION_CYCLE = `${CURRENT_ADMISSION_YEAR}–${String(CURRENT_ADMISSION_YEAR + 1).slice(-2)}`;
export const ADMISSION_YEAR_OPTIONS: number[] = [
  CURRENT_ADMISSION_YEAR,
  CURRENT_ADMISSION_YEAR + 1,
  CURRENT_ADMISSION_YEAR + 2,
];

/**
 * Formats a CET percentile without misleadingly rounding 99.9987654 up to 100.00.
 * Truncates to `decimals` places unless the actual value is >= 100.
 */
export function formatCetPercentile(
  val: number | null | undefined,
  decimals: number = 2
): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (val >= 100) return `100.${'0'.repeat(decimals)}%`;
  const factor = Math.pow(10, decimals);
  const truncated = Math.floor(val * factor) / factor;
  return `${truncated.toFixed(decimals)}%`;
}

/**
 * Exact 7-decimal CET percentile formatter for cutoff explorers and college profiles.
 */
export function formatCetPercentileExact(val: number | null | undefined): string {
  return formatCetPercentile(val, 7);
}

/**
 * Explicit non-misleading label when verified CAP cutoff is unavailable.
 * Never substitutes "Merit" for missing data.
 */
export function formatMissingCutoffLabel(admissionRoute?: string | null): string {
  if (admissionRoute === 'Non-CAP' || admissionRoute === 'Direct') {
    return 'Direct Application';
  }
  if (admissionRoute === 'Institute Level') {
    return 'Institute Level';
  }
  return 'Not Available';
}

export function formatInrLakhs(val: number | null | undefined): string {
  if (!val) return '—';
  return `₹${(val / 100000).toFixed(1)} L`;
}

export function formatLpa(val: number | null | undefined): string {
  if (!val) return '—';
  return `₹${val} LPA`;
}
