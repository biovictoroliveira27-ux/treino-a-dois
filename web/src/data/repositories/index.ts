import { S, DEL, write, put, getSessionDoc, Op } from "../syncEngine";
import { Person, P, today, clone } from "../../domain/util";
import { Plan, Workout, defaultPlan } from "../../domain/plan";
import { tpl, toWorkout } from "../../domain/workoutBank";
import type { Exercise } from "../../domain/exerciseLibrary";
import { setCustom } from "../../domain/exerciseLibrary";
import { Session, derive, hasSets, statKey, PR } from "../../domain/session";
import type { Hist } from "../../domain/progression";
import { Cal, Goal, GOAL0, dayEntries } from "../../domain/calendar";

const pick = (prefix: string) => Object.keys(S.a).filter(k => k.startsWith(prefix)).map(k => ({ key: k.slice(prefix.length), d: S.a[k] }));

/* ---------- Planos e exercícios criados pelo casal ---------- */
export const plansRepo = {
  all: (): Plan[] => pick("plan~").map(x => x.d as Plan).sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0) || (b.at || 0) - (a.at || 0)),
  active(): Plan { const l = this.all().filter(p => !p.archived); return l.find(p => p.active) || l[0] || defaultPlan(); },
  get(id: string) { return S.a["plan~" + id] as Plan | undefined; },
  save(p: Plan) { return write([{ kind: "a", id: "plan~" + p.id, data: { ...clone(p), at: Date.now() }, replace: true }]).catch(() => { }); },
  activate(id: string) { return write(this.all().filter(p => p.active !== (p.id === id) || p.id === id).map(p => ({ kind: "a", id: "plan~" + p.id, data: { active: p.id === id, ...(p.id === id ? { archived: false, at: Date.now() } : {}) } } as Op))).catch(() => { }); },
  patch(id: string, d: Partial<Plan>) { put("a", "plan~" + id, { ...d, at: Date.now() }); }
};
export const libRepo = {
  sync() { setCustom(pick("lib~").map(x => x.d as Exercise)); },
  add(list: Exercise[]) { if (list.length) { write(list.map(e => ({ kind: "a", id: "lib~" + e.id, data: { ...e }, replace: true } as Op))).catch(() => { }); this.sync(); } }
};

/* ---------- Histórico por exercício: última vez, recordes e anotação ---------- */
export const statsRepo = {
  hist: (p: Person, ex: string): Hist => (S.a["stat~" + statKey(p, ex)]?.h || {}) as Hist,
  note: (p: Person, ex: string): string => S.a["stat~" + statKey(p, ex)]?.note || "",
  setNote(p: Person, ex: string, note: string) { put("a", "stat~" + statKey(p, ex), { p, ex, note }); },
  list: (p: Person) => pick(`stat~${p}~`).filter(x => Object.keys(x.d.h || {}).length).map(x => ({ ex: x.key, h: x.d.h as Hist }))
};

/* ---------- Metas do casal ---------- */
export const goalRepo = { get: (): Goal => ({ ...GOAL0, ...(S.a["cfg~meta"] || {}) }) as Goal, set(g: Partial<Goal>) { put("a", "cfg~meta", g as any); }, restWeek(monday: string, on: boolean) { put("a", "cfg~meta", { rest: { [monday]: on ? true : DEL } }); } };

export const gestRepo = { get: (): { d: string; w: number; dd: number } | null => { const g = S.a["cfg~gest"]; return g?.d ? { d: g.d, w: g.w, dd: g.dd || 0 } : null; }, set(g: { d: string; w: number; dd: number }) { put("a", "cfg~gest", g); } };

/* ---------- Peso corporal: um documento por ano ---------- */
export const weightRepo = {
  all: (p: Person) => pick("bw~").flatMap(x => Object.entries((x.d[p] || {}) as Record<string, number>)).map(([d, v]) => ({ d, v })).sort((a, b) => (a.d < b.d ? -1 : 1)),
  set(p: Person, d: string, v: number | null) { put("a", "bw~" + d.slice(0, 4), { [p]: { [d]: v == null ? DEL : v } }); }
};

/* ---------- Sessões ---------- */
/** Tem séries que ainda não entraram no calendário e no histórico? */
const stale = (s: Session) => !s.committed || (s.ua || 0) > s.committed + 500;
const own = (s: any): Session => s as Session;
export const sessionsRepo = {
  recent: () => Object.values(S.s) as Session[],
  /** Trocar kg/barras antes da 1ª série grava o exercício sem a lista de séries: completa aqui para todos. */
  get(id: string) { const s = S.s[id] as Session | undefined; if (s?.sets) P.forEach(p => Object.values(s.sets[p] || {}).forEach(l => { if (l && !l.s) l.s = {}; })); return s; },
  load: async (id: string) => (await getSessionDoc(id)) as Session | null,
  patch(id: string, d: any) { put("s", id, { ...d, ua: Date.now() }); },
  /** Refaz calendário, histórico e recordes da sessão. Por padrão soma ao que está na nuvem (o par pode estar registrando no outro celular); replace troca tudo (edição manual). */
  commit(input: Session, replace = false): { prs: Partial<Record<Person, PR[]>> } {
    const s = clone(input), old = s.keys || {}; s.sets = s.sets || {}; s.ua = Date.now();
    const r = derive(s, k => S.a["stat~" + k]?.h); s.prs = { ela: r.prs.ela || [], ele: r.prs.ele || [] }; s.keys = {}; s.who = r.entry.who; s.committed = Date.now();
    const ops: Op[] = [];
    Object.keys(r.stats).forEach(k => { s.keys![k] = true; const i = k.indexOf("~"); ops.push({ kind: "a", id: "stat~" + k, data: { p: k.slice(0, i), ex: k.slice(i + 1), h: { [s.id]: r.stats[k] } } }); });
    Object.keys(old).filter(k => !r.stats[k]).forEach(k => { ops.push({ kind: "a", id: "stat~" + k, data: { h: { [s.id]: DEL } } }); if (!replace) (s.keys as any)[k] = DEL; });
    ops.push({ kind: "a", id: "cal~" + s.dt.slice(0, 7), data: { days: { [s.dt]: { [s.id]: r.entry } } } }, { kind: "s", id: s.id, data: s as any, replace });
    write(ops).catch(() => { });
    return { prs: r.prs };
  },
  remove(s: Session) {
    const ops: Op[] = Object.keys(s.keys || {}).map(k => ({ kind: "a", id: "stat~" + k, data: { h: { [s.id]: DEL } } } as Op));
    ops.push({ kind: "a", id: "cal~" + s.dt.slice(0, 7), data: { days: { [s.dt]: { [s.id]: DEL } } } }, { kind: "s", id: s.id, del: true });
    write(ops).catch(() => { });
  },
  /** Treinos de dias anteriores que ficaram abertos entram no calendário sozinhos. */
  closeStale(activeId?: string) { this.recent().filter((s: Session) => s.dt < today() && s.id !== activeId && stale(s) && hasSets(s)).forEach((s: Session) => { const last = Math.max(0, ...P.flatMap(p => Object.values(s.sets?.[p] || {}).flatMap(l => Object.values(l.s || {}).map(x => x.at || 0)))); this.commit({ ...s, fin: s.fin || last || Date.now(), dur: s.dur || (s.st && last > s.st ? Math.round((last - s.st) / 1000) : 0) }); }); }
};

/* ---------- Calendário: um documento por mês, mais o que está em andamento hoje ---------- */
export const calendarRepo = {
  cal(): Cal {
    const out: Cal = {}; pick("cal~").forEach(x => Object.entries(x.d.days || {}).forEach(([d, v]) => { out[d] = { ...(v as any) }; }));
    sessionsRepo.recent().forEach(s => { if (!stale(s) || !hasSets(s)) return; (out[s.dt] = out[s.dt] || {})[s.id] = derive(own(s), k => S.a["stat~" + k]?.h).entry; });
    return out;
  },
  day(d: string) { return dayEntries(this.cal(), d); }
};

/* ---------- Ao vivo ---------- */
export const liveRepo = {
  get: () => (S.a["live~current"] || {}) as any,
  tell(p: Person, d: any) { put("a", "live~current", { [p]: { ...d, at: Date.now() } }); },
  react(from: Person, e: string) { put("a", "live~current", { react: { from, e, at: Date.now() } }); }
};
export const metaRepo = { mig: () => S.a["meta~mig"] as any };

/* ---------- Banco: exercícios editados, favoritos e treinos salvos pelo casal ---------- */
export const exRepo = {
  save(e: Exercise) { write([{ kind: "a", id: "lib~" + e.id, data: { ...e }, replace: true }]).catch(() => { }); libRepo.sync(); },
  reset(id: string) { write([{ kind: "a", id: "lib~" + id, del: true }]).catch(() => { }); libRepo.sync(); },
  favs: (): Record<string, boolean> => (S.a["cfg~fav"]?.ids || {}) as any,
  fav(id: string) { const on = this.favs()[id]; put("a", "cfg~fav", { ids: { [id]: on ? DEL : true } }); }
};
export const bankRepo = {
  mine: (): Workout[] => pick("wk~").map(x => x.d as any).sort((a, b) => (b.at || 0) - (a.at || 0)),
  save(w: Workout) { write([{ kind: "a", id: "wk~" + w.id, data: { ...clone(w), at: Date.now() } as any, replace: true }]).catch(() => { }); },
  remove(id: string) { write([{ kind: "a", id: "wk~" + id, del: true }]).catch(() => { }); }
};
/** Acha um treino pelo id em qualquer lugar: plano em uso, outros planos, treinos salvos ou banco do app. */
export function findWorkout(id: string): Workout | undefined {
  const pl = plansRepo.active(), t = id.startsWith("b-") ? tpl(id.slice(2)) : undefined;
  return pl.workouts.find(w => w.id === id) || plansRepo.all().flatMap(p => p.workouts).find(w => w.id === id) || bankRepo.mine().find(w => w.id === id) || (t && toWorkout(t, { ela: pl.gest ? pl.phase || 1 : 0 }).w);
}
