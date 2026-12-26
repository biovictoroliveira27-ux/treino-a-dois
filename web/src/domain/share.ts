import type { Session } from "./session";
import { countSets, okList, volOf } from "./session";
import { Muscle, MUSCLES, getEx } from "./exerciseLibrary";
import { Person, P, durText } from "./util";
import { shortTitle } from "./plan";
/** Uma anilha da pilha: um exercício (ou, no mês, um treino). w = trabalho, de 0 a 1. */
export interface Slab { n: string; w: number; who: Person[]; pr?: boolean }
/** O que vai na imagem compartilhada. Nada de peso corporal, anotações ou gestação. */
export interface ShareData { title: string; date: string; who: Person[]; stats: [string, string][]; slabs: Slab[] }
const LEGS: Muscle[] = ["quadriceps", "posterior", "gluteo", "panturrilha"];
/** Nome pelos músculos realmente treinados. */
export function muscleTitle(load: Partial<Record<Muscle, number>>, fallback: string): string {
  const l = (Object.entries(load) as [Muscle, number][]).sort((a, b) => b[1] - a[1]), tot = l.reduce((t, x) => t + x[1], 0); if (!tot) return fallback;
  const legs = l.filter(x => LEGS.includes(x[0])).reduce((t, x) => t + x[1], 0) / tot; if (legs >= .7) return "Pernas";
  if (legs >= .25 && l.length >= 4) return "Corpo todo";
  const two = l[1] && l[1][1] >= l[0][1] * .4, BIG: Muscle[] = ["peito", "costas"], up = (s: string) => s.toLowerCase(); let [a, b] = l; if (two && BIG.includes(b[0]) && !BIG.includes(a[0])) [a, b] = [b, a]; // o músculo grande vem primeiro
  return two ? `${MUSCLES[a[0]]} e ${up(MUSCLES[b[0]])}` : MUSCLES[a[0]];
}
export function shareData(s: Session, who: Person[], showKg: boolean): ShareData {
  const ps = who.filter(p => countSets(s, p)), load: Partial<Record<Muscle, number>> = {}, by = new Map<string, Slab>(); let sets = 0, kg = 0, pr = 0;
  const order = (s.items || []).map(i => i.k), add = (k: string, p: Person) => { const l = s.sets?.[p]?.[k], ok = okList(l); if (!l || !ok.length) return; const e = getEx(l.ex), m = e.muscle; load[m] = (load[m] || 0) + ok.length; const id = ps.length > 1 && s.sets?.[p === "ela" ? "ele" : "ela"]?.[k] ? k : `${k}|${p}`, o = by.get(id) || { n: e.name, w: 0, who: [] as Person[] }; o.w += ok.reduce((t, x) => t + (x.r || 8), 0) / (l.mu === "s" || l.mu === "m" ? 3 : 1); if (!o.who.includes(p)) o.who.push(p); if (s.prs?.[p]?.some(x => x.ex === l.ex)) o.pr = true; by.set(id, o); };
  const keys = [...new Set([...order, ...ps.flatMap(p => Object.keys(s.sets?.[p] || {}))])]; keys.forEach(k => ps.forEach(p => add(k, p)));
  // Exercícios diferentes no mesmo lugar do treino: a anilha leva o nome do músculo
  keys.forEach(k => { const o = by.get(k), a = s.sets?.ela?.[k], b = s.sets?.ele?.[k]; if (o && a && b && a.ex !== b.ex && okList(a).length && okList(b).length) { const x = getEx(a.ex), y = getEx(b.ex); o.n = x.muscle === y.muscle ? MUSCLES[x.muscle] : `${MUSCLES[x.muscle]} e ${MUSCLES[y.muscle].toLowerCase()}`; } });
  const slabs: Slab[] = []; by.forEach(x => { const o = slabs.find(y => y.n === x.n); if (!o) return slabs.push(x); o.w += x.w; o.pr = o.pr || x.pr; x.who.forEach(p => { if (!o.who.includes(p)) o.who.push(p); }); });
  ps.forEach(p => { sets += countSets(s, p); kg += volOf(s, p); pr += s.prs?.[p]?.length || 0; });
  kg = Math.round(kg); const stats: [string, string][] = [];
  if (showKg && kg > 0) stats.push([kg.toLocaleString("pt-BR"), "quilos"]); if (!pr || !stats.length) stats.push([String(sets), sets === 1 ? "série" : "séries"]); if (pr) stats.push([String(pr), pr === 1 ? "recorde" : "recordes"]); if (s.dur) stats.push([durText(s.dur), "de treino"]);
  return { title: muscleTitle(load, shortTitle({ title: s.n })), date: s.dt, who: ps, stats, slabs };
}
export { P };
