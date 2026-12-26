import type { Session } from "./session";
import { countSets, okList, volOf } from "./session";
import { Muscle, getEx } from "./exerciseLibrary";
import { Person, P, durText } from "./util";
import { shortTitle } from "./plan";
/** Uma anilha da pilha: um exercício (ou, no mês, um treino). w = trabalho, de 0 a 1. */
export interface Slab { n: string; w: number; who: Person[]; pr?: boolean }
/** O que vai na imagem compartilhada. Nada de peso corporal, anotações ou gestação. */
export interface ShareData { title: string; date: string; who: Person[]; stats: [string, string][]; slabs: Slab[]; load: Partial<Record<Muscle, number>>; /** volume total em kg: peso × repetições de todas as séries; 0 = não mostrar */ vol: number }
/** Parte comum de dois nomes: "Supino reto com barra" e "Supino na máquina" viram "Supino". Vazio se não houver. */
export function stem(a: string, b: string): string { const x = a.replace(/\s*\(.*\)$/, "").split(" "), y = b.replace(/\s*\(.*\)$/, "").split(" "), o: string[] = []; for (let i = 0; i < Math.min(x.length, y.length) && x[i].toLowerCase() === y[i].toLowerCase(); i++) o.push(x[i]); while (o.length && /^(com|na|no|de|da|do|em|até|a|o|e)$/i.test(o[o.length - 1])) o.pop(); return o.join(" "); }
export function shareData(s: Session, who: Person[], showKg: boolean): ShareData {
  const ps = who.filter(p => countSets(s, p)), load: Partial<Record<Muscle, number>> = {}, by = new Map<string, Slab>(); let sets = 0, kg = 0, pr = 0;
  const order = (s.items || []).map(i => i.k), add = (k: string, p: Person) => { const l = s.sets?.[p]?.[k], ok = okList(l); if (!l || !ok.length) return; const e = getEx(l.ex), m = e.muscle; load[m] = (load[m] || 0) + ok.length; const q = s.sets?.[p === "ela" ? "ele" : "ela"]?.[k], common = ps.length > 1 && q && okList(q).length ? (q.ex === l.ex ? e.name : stem(e.name, getEx(q.ex).name)) : "", id = common ? k : `${k}|${p}`, o = by.get(id) || { n: common || e.name, w: 0, who: [] as Person[] }; o.w += ok.reduce((t, x) => t + (x.r || 8), 0) / (l.mu === "s" || l.mu === "m" ? 3 : 1); if (!o.who.includes(p)) o.who.push(p); if (s.prs?.[p]?.some(x => x.ex === l.ex)) o.pr = true; by.set(id, o); };
  const keys = [...new Set([...order, ...ps.flatMap(p => Object.keys(s.sets?.[p] || {}))])]; keys.forEach(k => ps.forEach(p => add(k, p)));
  const slabs: Slab[] = []; by.forEach(x => { const o = slabs.find(y => y.n === x.n); if (!o) return slabs.push(x); o.w += x.w; o.pr = o.pr || x.pr; x.who.forEach(p => { if (!o.who.includes(p)) o.who.push(p); }); });
  ps.forEach(p => { sets += countSets(s, p); kg += volOf(s, p); pr += s.prs?.[p]?.length || 0; });
  const stats: [string, string][] = [[String(sets), sets === 1 ? "série" : "séries"]]; if (pr) stats.push([String(pr), pr === 1 ? "recorde" : "recordes"]); if (s.dur) stats.push([durText(s.dur), "de treino"]);
  return { title: shortTitle({ title: s.n }), date: s.dt, who: ps, stats, slabs, load, vol: showKg ? Math.round(kg) : 0 };
}
export { P };
