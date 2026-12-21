export interface Piece { text: string; bold: boolean }

/** Splits "a *big* day" into plain and bold pieces. A lone * stays as typed. */
export function pieces(text: string): Piece[] {
  return text.split(/(\*[^*\n]+\*)/).filter(Boolean).map(s =>
    s.length > 2 && s.startsWith('*') && s.endsWith('*') ? { text: s.slice(1, -1), bold: true } : { text: s, bold: false });
}
