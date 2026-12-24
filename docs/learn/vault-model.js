(() => {
  const UNIT = 10n ** 18n;
  const BPS = 10_000n;
  const MAX_FEE_BPS = 100n;

  function parseAmount(text) {
    const match = /^(\d{1,12})(?:\.(\d{1,18}))?$/.exec(text.trim());
    if (!match) return null;
    return BigInt(match[1]) * UNIT + BigInt((match[2] ?? "").padEnd(18, "0"));
  }

  function formatAmount(value, digits = 4) {
    const whole = (value / UNIT).toString().replace(/\B(?=(\d{3})+$)/g, ",");
    const fraction = (value % UNIT).toString().padStart(18, "0").slice(0, digits);
    return `${whole}.${fraction}`;
  }

  function quote({ deposit, yieldAmount, feeBps }) {
    if (deposit <= 0n) throw new RangeError("deposit must be above zero");
    if (yieldAmount < 0n) throw new RangeError("yield must not be negative");
    if (feeBps < 0n || feeBps > MAX_FEE_BPS) throw new RangeError("fee out of range");

    const shares = deposit;
    const gross = deposit + yieldAmount;
    const price = (gross * UNIT) / shares;
    const fee = (gross * feeBps + BPS - 1n) / BPS;
    return { shares, price, gross, fee, payout: gross - fee };
  }

  globalThis.KOSHA_MODEL = { UNIT, MAX_FEE_BPS, parseAmount, formatAmount, quote };
})();
