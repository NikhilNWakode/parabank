/**
 * Money helpers. Amounts are compared as whole cents (2550 instead of 25.50),
 * because decimal numbers are not exact in JavaScript (0.1 + 0.2 !== 0.3).
 */

/** "$1,234.56", "-$50.00" or 25.5 -> cents (123456, -5000, 2550). */
export function toCents(value: string | number): number {
  const text = String(value).replace(/[$,\s]/g, '');
  const amount = Number(text);
  if (text === '' || Number.isNaN(amount)) throw new Error(`Not a money value: "${value}"`);
  return Math.round(amount * 100);
}

/** Cents -> the way ParaBank displays money: 2550 -> "$25.50", -500 -> "-$5.00". */
export function formatUsd(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const dollars = (Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign}$${dollars}`;
}

/** Cents -> the text typed into an amount field: 2550 -> "25.50". */
export function toAmountInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
