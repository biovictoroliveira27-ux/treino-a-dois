import { Person, P, parse, ymd, addDays, weekStart } from "./util";
/** Um registro do índice mensal. As marcas de cada pessoa são mapas para os dois celulares gravarem sem se sobrescrever. */
export interface CalEntry { w: string; c: string; n: string; kind: "treino" | "cardio" | "livre"; src: string; who: Partial<Record<Person, boolean>>; dur?: number; pr?: Partial<Record<Person, number>>; sets?: Partial<Record<Person, number>>; vol?: Partial<Record<Person, number>>; at?: number; note?: string }
export type Day = Record<string, CalEntry>;
export type Cal = Record<string, Day>;
export interface Goal { type: "each" | "together"; ela: number; ele: number; together: number; rest: Record<string, boolean> }
export const GOAL0: Goal = { type: "each", ela: 3, ele: 3, together: 3, rest: {} };

export const dayEntries = (cal: Cal, d: string) => Object.entries(cal[d] || {}).filter(([, e]) => e && e.who && (e.who.ela || e.who.ele)).map(([id, e]) => ({ id, ...e }));
export const trained = (cal: Cal, d: string, p: Person) => dayEntries(cal, d).some(e => e.who[p]);
export const togetherOn = (cal: Cal, d: string) => dayEntries(cal, d).some(e => e.who.ela && e.who.ele);
export const dates = (cal: Cal) => Object.keys(cal).filter(d => dayEntries(cal, d).length).sort();

export function dayMark(cal: Cal, d: string, f: "casal" | Person) {
  const all = dayEntries(cal, d).filter(e => f === "casal" || e.who[f]);
  const main = all.filter(e => e.kind === "treino"), ela = main.some(e => e.who.ela) && f !== "ele", ele = main.some(e => e.who.ele) && f !== "ela";
  return { ela, ele, code: [...new Set(main.map(e => e.c))].join("+"), extra: all.some(e => e.kind !== "treino"), pr: all.some(e => (f === "casal" ? P : [f]).some(p => (e.pr?.[p as Person] || 0) > 0)), any: all.length > 0 };
}
export function range(cal: Cal, a: string, b: string) {
  const r = { ela: 0, ele: 0, together: 0, days: 0, sessions: 0, pr: 0, dur: 0, by: {} as Record<string, { c: string; n: string; count: number }> };
  dates(cal).filter(d => d >= a && d <= b).forEach(d => {
    const es = dayEntries(cal, d); r.days++;
    if (es.some(e => e.who.ela)) r.ela++; if (es.some(e => e.who.ele)) r.ele++; if (es.some(e => e.who.ela && e.who.ele)) r.together++;
    es.forEach(e => { r.sessions++; r.dur += e.dur || 0; r.pr += (e.pr?.ela || 0) + (e.pr?.ele || 0); const k = e.kind === "treino" ? e.w : e.kind; (r.by[k] = r.by[k] || { c: e.kind === "treino" ? e.c : "", n: e.kind === "cardio" ? "Cardio" : e.kind === "livre" ? "Treino livre" : e.n, count: 0 }).count++; });
  });
  return r;
}
export const monthRange = (ym: string): [string, string] => { const d = parse(ym + "-01"); return [ym + "-01", ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12))]; };

export function weekCount(cal: Cal, monday: string) { return range(cal, monday, addDays(monday, 6)); }
export function weekMet(cal: Cal, monday: string, g: Goal, f: "casal" | Person = "casal") {
  const c = weekCount(cal, monday);
  if (f === "ela") return c.ela >= g.ela; if (f === "ele") return c.ele >= g.ele;
  return g.type === "together" ? c.together >= g.together : c.ela >= g.ela && c.ele >= g.ele;
}
/** Semanas seguidas batendo a meta. Semana marcada como descanso não soma nem quebra; a atual só soma. */
export function streak(cal: Cal, g: Goal, now: string, f: "casal" | Person = "casal") {
  const all = dates(cal); if (!all.length) return { cur: 0, best: 0 };
  let w = weekStart(all[0]), run = 0, best = 0; const cur = weekStart(now);
  for (; w <= cur; w = addDays(w, 7)) {
    if (weekMet(cal, w, g, f)) { run++; best = Math.max(best, run); } else if (!g.rest?.[w] && w !== cur) run = 0;
  }
  return { cur: run, best };
}
export function milestones(cal: Cal, g: Goal, now: string) {
  const tog = dates(cal).filter(d => togetherOn(cal, d)).length, s = streak(cal, g, now);
  const out = [10, 25, 50, 100, 200].map(n => ({ id: "t" + n, name: `${n} treinos juntos`, have: Math.min(tog, n), need: n }));
  [4, 8, 12].forEach(n => out.push({ id: "s" + n, name: `${n} semanas seguidas na meta`, have: Math.min(s.best, n), need: n }));
  const perfect = [...new Set(dates(cal).map(d => d.slice(0, 7)))].filter(m => perfectMonth(cal, g, m, now)).length;
  out.push({ id: "pm", name: "Mês perfeito: todas as semanas na meta", have: Math.min(1, perfect), need: 1 });
  return { together: tog, list: out };
}
export function perfectMonth(cal: Cal, g: Goal, ym: string, now: string) {
  const [a, b] = monthRange(ym); if (b >= now) return false;
  let w = weekStart(a), ok = 0; if (w < a) w = addDays(w, 7);
  for (; addDays(w, 6) <= b; w = addDays(w, 7)) { if (g.rest?.[w]) continue; if (!weekMet(cal, w, g)) return false; ok++; }
  return ok > 0;
}
export function bestMonth(cal: Cal, year: string) {
  const c: Record<string, number> = {}; dates(cal).filter(d => d.startsWith(year)).forEach(d => { c[d.slice(0, 7)] = (c[d.slice(0, 7)] || 0) + 1; });
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0] || null;
}
