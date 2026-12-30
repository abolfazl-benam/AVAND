export const MONEY_STEP = 50000;

export function parseMoney(raw: string, allowZero = false): number | null {
  const normalized = raw.trim().replace(/[۰-۹٠-٩]/g, (ch) => {
    const fa = "۰۱۲۳۴۵۶۷۸۹".indexOf(ch);
    return String(fa >= 0 ? fa : "٠١٢٣٤٥٦٧٨٩".indexOf(ch));
  });
  // Accept ungrouped digits or correctly grouped thousands, not decimals/signs.
  if (!/^\d+$/.test(normalized) && !/^\d{1,3}(?:[,٬]\d{3})+$/.test(normalized)) return null;
  const amount = Number(normalized.replace(/[,٬]/g, ""));
  return Number.isSafeInteger(amount) && amount >= (allowZero ? 0 : MONEY_STEP) &&
    amount % MONEY_STEP === 0 ? amount : null;
}
