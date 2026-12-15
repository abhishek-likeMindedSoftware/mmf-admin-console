/** "NotLinked" → "Not linked", "AdditionalStepRequired" → "Additional step required" (sentence case). */
export function humanize(value: string): string {
  const words = value
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .trim()
    .split(/\s+/);
  return words
    .map((word, index) => (index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word.toLowerCase()))
    .join(' ');
}

/** Shown wherever a SASID appears: only the last four digits are ever sent or shown. */
export function sasidEnding(last4: string): string {
  return `SASID ending ${last4}`;
}

const numberFormat = new Intl.NumberFormat('en-US');

/** "1,120". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** "Erin Walsh" → "EW", "Dana" → "D": the letters an avatar shows. Empty for a blank name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}
