export function normalizeTunisianPhone(input: string): string | null {
  // Postel's law: Arabic digits (and their Persian forms, from some phone keyboards) count as digits.
  const ascii = input.replace(/[٠-٩]/g, (n) => String("٠١٢٣٤٥٦٧٨٩".indexOf(n))).replace(/[۰-۹]/g, (n) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(n)));
  if (!/^[+\d\s()./-]+$/.test(ascii)) return null;
  let digits = ascii.replace(/\D/g, "");
  if (digits.startsWith("00216")) digits = digits.slice(5);
  else if (digits.length === 11 && digits.startsWith("216")) digits = digits.slice(3);
  return /^[2-9]\d{7}$/.test(digits) ? `+216${digits}` : null;
}

// A Tunisian company's tax number (« matricule fiscal »): seven digits and a control letter, then its two code letters and
// the establishment's three digits (1234567/A/B/M/000). Taken however it is written (spaces, dots, dashes, small letters,
// Arabic digits, the last parts missing) and shown back the usual way; null when it cannot be one.
export function normalizeTaxNumber(input: string): string | null {
  const ascii = input.replace(/[٠-٩]/g, (n) => String("٠١٢٣٤٥٦٧٨٩".indexOf(n))).replace(/[۰-۹]/g, (n) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(n)));
  const match = /^(\d{1,7})([A-Z])(?:([A-Z])([A-Z])(\d{3})?)?$/.exec(ascii.toUpperCase().replace(/[\s./\\_-]+/g, ""));
  if (!match) return null;
  const [, digits, key, first, second, branch] = match;
  return [digits.padStart(7, "0"), key, first, second, branch].filter(Boolean).join("/");
}

export function switchLocalePath(pathname: string, locale: "fr" | "ar" | "en"): string {
  return pathname.replace(/^\/(fr|ar|en)(?=\/|$)/, `/${locale}`);
}
