import type { Person } from "./util";
/** Uma série registrada. u: kg ou br (barras da polia). */
export interface SetRec { kg: number | null; r: number | null; ok: boolean; u?: string; at?: number; src?: string }
/** Histórico compacto de uma sessão de um exercício. s = "24x12|24x11" ("x12" sem carga). */
export interface HistEntry { d: string; u: string; s: string; w?: string; at?: number }
export type Hist = Record<string, HistEntry>;
export interface HSet { kg: number | null; r: number | null }

export const packSets = (sets: SetRec[]) => sets.map(s => `${s.kg ?? ""}x${s.r ?? ""}`).join("|");
export const unpack = (s: string): HSet[] => !s ? [] : s.split("|").map(x => { const [a, b] = x.split("x"); return { kg: a === "" ? null : +a, r: b === "" ? null : +b }; });

export const e1rm = (kg: number | null, r: number | null) => (kg == null || !r ? 0 : kg * (1 + r / 30));
export const maxLoad = (sets: HSet[]) => sets.reduce<number | null>((m, s) => (s.kg != null && (m == null || s.kg > m) ? s.kg : m), null);
export const bestE1 = (sets: HSet[]) => Math.max(0, ...sets.map(s => e1rm(s.kg, s.r)));
export const vol = (sets: HSet[]) => sets.reduce((t, s) => t + (s.kg || 0) * (s.r || 0), 0);

export const entries = (h: Hist | undefined, unit?: string, skip?: string) => Object.keys(h || {})
  .filter(id => id !== skip && h![id] && (!unit || h![id].u === unit)).map(id => ({ id, ...h![id], sets: unpack(h![id].s) }))
  .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0));

export function lastEntry(h: Hist | undefined, skip?: string, upTo?: string) {
  const l = entries(h, undefined, skip).filter(e => !upTo || e.d <= upTo); return l[l.length - 1] || null;
}
export function bestBefore(h: Hist | undefined, unit: string, skip?: string, upTo?: string): number | null {
  return entries(h, unit, skip).filter(e => !upTo || e.d <= upTo).reduce<number | null>((b, e) => { const m = maxLoad(e.sets); return m != null && (b == null || m > b) ? m : b; }, null);
}
/** Recorde só existe quando já havia um registro anterior na mesma unidade. */
export const isPR = (h: Hist | undefined, kg: number | null, unit: string, skip?: string, upTo?: string) => {
  const b = bestBefore(h, unit, skip, upTo); return kg != null && b != null && kg > b;
};
export function allPRs(h: Hist | undefined) {
  const best: Record<string, number> = {}, out: { d: string; u: string; kg: number; prev: number; id: string }[] = [];
  entries(h).forEach(e => { const m = maxLoad(e.sets); if (m == null) return; const b = best[e.u]; if (b != null && m > b) out.push({ d: e.d, u: e.u, kg: m, prev: b, id: e.id }); if (b == null || m > b) best[e.u] = m; });
  return out;
}

export const step = (kg: number | null, unit: string) => (unit === "br" || (kg || 0) < 20 ? 1 : 2);
export const bump = (kg: number, unit: string) => (unit === "br" || kg < 20 ? 1 : kg < 80 ? 2 : 4);
/** Bateu o topo da faixa em todas as séries da última vez? Devolve a nova carga sugerida. */
export function suggest(last: { sets: HSet[]; u: string } | null, n: number, hi: number): { kg: number; inc: number } | null {
  if (!last || !hi || last.sets.length < n || !last.sets.every(s => (s.r || 0) >= hi)) return null;
  const top = maxLoad(last.sets); if (top == null) return null;
  const inc = bump(top, last.u); return { kg: +(top + inc).toFixed(2), inc };
}

/** Descanso automático: lê o padrão "3 × 8–12" */
export function parseSeries(s: string) { const m = (s || "").match(/^(\d+)\s*[×x]\s*(\d+)(?:\s*[–-]\s*(\d+))?/); return { n: m ? +m[1] : 3, lo: m ? +m[2] : 0, hi: m ? +(m[3] || m[2]) : 0 }; }
export function movingAvg(pts: { d: string; v: number }[], days = 7) {
  const t = (s: string) => Date.parse(s + "T12:00:00Z") / 864e5;
  return pts.map(p => { const w = pts.filter(q => t(q.d) <= t(p.d) && t(q.d) > t(p.d) - days); return { d: p.d, v: w.reduce((a, q) => a + q.v, 0) / w.length }; });
}
