import type { Session } from "./session";
import { countSets, okList, volOf } from "./session";
import { Muscle, getEx } from "./exerciseLibrary";
import { Person, P, durText } from "./util";
import { shortTitle } from "./plan";
/** O que vai na imagem compartilhada. Nada de peso corporal, anotações ou gestação. */
export interface ShareData { title: string; date: string; who: Person[]; hero: number; heroLabel: string; stats: [string, string][]; load: Partial<Record<Muscle, number>> }
export function shareData(s: Session, who: Person[], showKg: boolean): ShareData {
  const ps = who.filter(p => countSets(s, p)), load: ShareData["load"] = {}; let sets = 0, kg = 0, pr = 0; const exs = new Set<string>();
  ps.forEach(p => { sets += countSets(s, p); kg += volOf(s, p); pr += s.prs?.[p]?.length || 0; Object.values(s.sets?.[p] || {}).forEach(l => { const n = okList(l).length; if (!n) return; exs.add(l.ex); const m = getEx(l.ex).muscle; load[m] = (load[m] || 0) + n; }); });
  kg = Math.round(kg); const big = showKg && kg > 0, stats: [string, string][] = [];
  if (s.dur) stats.push([durText(s.dur), "de treino"]); if (big) stats.push([String(sets), sets === 1 ? "série" : "séries"]);
  if (pr) stats.push([String(pr), pr === 1 ? "recorde" : "recordes"]); else stats.push([String(exs.size), exs.size === 1 ? "exercício" : "exercícios"]);
  return { title: shortTitle({ title: s.n }), date: s.dt, who: ps, hero: big ? kg : sets, heroLabel: big ? "quilos levantados" : sets === 1 ? "série feita" : "séries feitas", stats, load };
}
export { P };
