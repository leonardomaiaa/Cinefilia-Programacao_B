// Formatação sem Intl, para funcionar igual em qualquer dispositivo.
const SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

/** "2026-08-15" -> { day: "15", month: "ago 2026" } */
export function splitDate(d: string | null): { day: string; month: string } {
  if (!d) return { day: "–", month: "" };
  const [y, m, day] = d.split("-");
  const idx = Number(m) - 1;
  return { day: day ?? "–", month: SHORT[idx] ? `${SHORT[idx]} ${y}` : "" };
}

/** "2026-08" -> "agosto de 2026" */
export function monthLong(k: string): string {
  const [y, m] = k.split("-");
  const name = LONG[Number(m) - 1];
  return name ? `${name} de ${y}` : "Sem data";
}

/** "2026-08" -> "ago 2026" */
export function monthShort(k: string): string {
  const [y, m] = k.split("-");
  const name = SHORT[Number(m) - 1];
  return name ? `${name} ${y}` : k;
}

/** Data local (não UTC) no formato YYYY-MM-DD. */
export function toISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const fmtDate = (s: string) => s.split("-").reverse().join("/");
export const fmtNum = (n: number) => String(n).replace(".", ",");
