/** Parse source-declared currency amounts exactly, without rounding. */
export function moneyToMinorUnits(
  input: string,
  exponent: number,
): number | null {
  const value = input.trim();
  if (
    !Number.isInteger(exponent) ||
    exponent < 0 ||
    exponent > 3 ||
    value.length > 20 ||
    !/^\d+(?:\.\d+)?$/.test(value)
  )
    return null;
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > exponent) return null;
  const minor =
    BigInt(whole!) * 10n ** BigInt(exponent) +
    BigInt(fraction.padEnd(exponent, "0") || "0");
  return minor <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(minor) : null;
}

/** Present a source-scaled integer without inventing currency precision. */
export function formatMinorUnits(
  amount: number,
  exponent: number,
  currency: string,
): string | null {
  if (
    !Number.isSafeInteger(amount) ||
    !Number.isInteger(exponent) ||
    exponent < 0 ||
    exponent > 3 ||
    !/^[A-Z]{3}$/.test(currency)
  )
    return null;
  const digits = Math.abs(amount)
    .toString()
    .padStart(exponent + 1, "0");
  const value = exponent
    ? `${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`
    : digits;
  return `${amount < 0 ? "-" : ""}${value} ${currency}`;
}
