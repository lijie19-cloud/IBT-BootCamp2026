const etbNumber = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format a whole-santim amount consistently across API messages and receipts. */
export function formatEtb(amountSantim: number): string {
  return `${etbNumber.format(amountSantim / 100)} ETB`;
}
