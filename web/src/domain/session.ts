import { Person, P } from "./util";
import type { Item } from "./plan";
import { SetRec, packSets, Hist, HistEntry, maxLoad, vol, bestBefore } from "./progression";
import type { CalEntry } from "./calendar";

export interface ExLog { ex: string; n?: string; u?: string; nk?: boolean; mu?: string; s: Record<string, SetRec> }
export interface Session {
  id: string; dt: string; w: string; c: string; n: string; kind: "treino" | "cardio" | "livre"; src: string; mode?: string;
  who: Partial<Record<Person, boolean>>; items?: Item[]; sets: Partial<Record<Person, Record<string, ExLog>>>;
  st?: number; fin?: number; dur?: number; note?: string; hr?: Partial<Record<Person, { avg: number; max: number }>>; ua?: number; committed?: number;
  prs?: Partial<Record<Person, PR[]>>; keys?: Record<string, boolean>; lg?: any;
}
export interface PR { ex: string; kg: number; prev: number; u: string }
export const okList = (l?: ExLog): SetRec[] => !l || !l.s ? [] : Object.keys(l.s).sort((a, b) => +a - +b).map(i => l.s[i]).filter(s => s && s.ok);
export const countSets = (s: Session, p: Person) => Object.values(s.sets?.[p] || {}).reduce((t, l) => t + okList(l).length, 0);
export const hasSets = (s: Session) => P.some(p => countSets(s, p) > 0);
export const volOf = (s: Session, p: Person) => Object.values(s.sets?.[p] || {}).reduce((t, l) => t + ((l.u || "kg") === "kg" ? vol(okList(l)) : 0), 0);
export const statKey = (p: Person, ex: string) => `${p}~${ex}`;

/** Junta as séries de uma sessão por exercício (o mesmo exercício pode aparecer duas vezes no treino). */
export function byExercise(s: Session, p: Person) {
  const out: Record<string, { u: string; sets: SetRec[]; nk: boolean }> = {};
  Object.keys(s.sets?.[p] || {}).forEach(k => {
    const l = s.sets[p]![k], ok = okList(l); if (!ok.length) return;
    const u = l.nk ? "nk" : l.u || ok[ok.length - 1].u || "kg", o = (out[l.ex] = out[l.ex] || { u, sets: [], nk: !!l.nk });
    ok.forEach(x => { if (l.nk || (x.u || u) === o.u) o.sets.push(x); });
  });
  return out;
}
/** Tudo o que precisa ser regravado quando uma sessão termina ou é editada. */
export function derive(s: Session, hist: (key: string) => Hist | undefined) {
  const stats: Record<string, HistEntry> = {}, prs: Partial<Record<Person, PR[]>> = {};
  P.forEach(p => {
    const by = byExercise(s, p);
    Object.keys(by).forEach(ex => {
      const o = by[ex], key = statKey(p, ex); stats[key] = { d: s.dt, u: o.u, s: packSets(o.sets), w: s.w, at: s.st || s.ua || 0 };
      const top = maxLoad(o.sets), b = o.nk ? null : bestBefore(hist(key), o.u, s.id, s.dt);
      if (top != null && b != null && top > b) (prs[p] = prs[p] || []).push({ ex, kg: top, prev: b, u: o.u });
    });
  });
  const who = { ela: !!s.who?.ela || countSets(s, "ela") > 0, ele: !!s.who?.ele || countSets(s, "ele") > 0 };
  const per = (f: (p: Person) => number) => ({ ela: f("ela"), ele: f("ele") });
  const entry: CalEntry = { w: s.w, c: s.c, n: s.n, kind: s.kind, src: s.src, who, dur: s.dur || 0, pr: per(p => prs[p]?.length || 0), sets: per(p => countSets(s, p)), vol: per(p => Math.round(volOf(s, p))), at: s.st || s.ua || 0, note: s.note || "" };
  return { entry, stats, prs };
}
