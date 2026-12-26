import { Session, okList, countSets } from "../domain/session";
import { Person, P, who, loadText, muText, fmt } from "../domain/util";
import { getEx } from "../domain/exerciseLibrary";
import { unpack, HSet } from "../domain/progression";
import { esc, icon, tag, trophy } from "../design-system/components/ui";
import { muscleIcon } from "../design-system/components/muscle";
import { named } from "../domain/plan";
import type { CalEntry } from "../domain/calendar";
export const setsText = (sets: HSet[], u: string, mu = "reps") => {
  if (!sets.length) return ""; const nk = u === "nk" || sets.every(s => s.kg == null), un = mu === "reps" ? "" : muText(mu);
  if (nk) return sets.map(s => fmt(s.r || 0) + un).join(" · ");
  const same = sets.every(s => s.kg === sets[0].kg); return same ? `${loadText(sets[0].kg, u)} × ${sets.map(s => fmt(s.r || 0)).join(" · ")}` : sets.map(s => `${s.kg == null ? "–" : fmt(s.kg)}×${fmt(s.r || 0)}`).join(" · ") + (u === "br" ? " barras" : " kg");
};
export const histText = (e: { s: string; u: string } | null, mu?: string) => (e ? setsText(unpack(e.s), e.u, mu) : "");
export const entryTitle = (e: { kind: string; n: string; c: string }) => (e.kind === "cardio" ? "Cardio" : e.kind === "livre" ? (e.n || "Treino livre") : /^[A-Z]\s*·/.test(e.n) || !e.c ? named(e.n) : `${e.c} · ${named(e.n)}`);
export function sessionDetail(s: Session) {
  return P.filter(p => countSets(s, p)).map(p => `<div class="col gap8 ${p}">${tag(p)}<div class="list">${Object.values(s.sets[p]!).filter(l => okList(l).length).map(l => { const pr = s.prs?.[p]?.some(x => x.ex === l.ex); return `<div class="row">${muscleIcon(getEx(l.ex).muscle, 32)}<div class="g col"><span>${esc(getEx(l.ex).name)}</span><span class="md sec">${setsText(okList(l), l.nk ? "nk" : l.u || "kg", l.mu)}</span></div>${pr ? `<span class="gold">${trophy()}</span>` : ""}</div>`; }).join("")}</div></div>`).join("");
}
export const prList = (s: Session) => P.flatMap(p => (s.prs?.[p] || []).map(x => `<div class="row"><span class="gold">${trophy(22)}</span><div class="g col"><span>${esc(getEx(x.ex).name)}</span><span class="md sec">${who(p)}: de ${loadText(x.prev, x.u)} para <b>${loadText(x.kg, x.u)}</b></span></div></div>`)).join("");
export const sum = (o?: Partial<Record<Person, number>>) => (o?.ela || 0) + (o?.ele || 0);
export type E = CalEntry & { id: string };
export { icon };
