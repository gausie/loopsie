// Not toLocaleString: mafia's Rhino throws "illegal radix 0" on it
export function numberWithCommas(x: number): string {
  return Math.round(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** With a + in front when it's positive, for showing a difference */
export const signedNumber = (x: number): string => `${x > 0 ? "+" : ""}${numberWithCommas(x)}`;

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
