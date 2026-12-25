import { Person, P, norm } from "./util";
import { getEx, resolveLegacy, setCustom, Exercise } from "./exerciseLibrary";
import { legacyDefault, legacyWorkout, legacyPres, Plan, Workout } from "./plan";
import { Session, derive, ExLog } from "./session";
import type { Hist, SetRec } from "./progression";
import type { CalEntry } from "./calendar";

export type LegacyDocs = Record<string, any>;
// Exercícios que já saíram do plano, mas podem ter registros na nuvem
const OLD: Record<string, any> = {
  "sex|4": { n: "Pull-through na polia (glúteo)", ela: {}, ele: {} }, "sab|6": { n: "Curl-up de McGill", ela: { nk: true, u: "reps" } }, "seg|6": { n: "Dead bug", ela: { nk: true, u: "reps" } }
};
const isSession = (d: any) => d && d.date && d.day && P.includes(d.person) && !d.type;
const isPeso = (d: any) => d && d.type === "peso" && d.date && P.includes(d.person) && d.kg != null;
const okOf = (d: any, k: string) => { const s = d?.sets?.[k]; return !s ? [] : Object.keys(s).sort((a, b) => +a - +b).map(j => s[j]).filter(v => v && v.ok); };
const hasOk = (d: any) => Object.keys(d?.sets || {}).some(k => okOf(d, k).length);

export interface Migrated { sessions: Record<string, Session>; plan: Plan; customs: Exercise[]; weights: Record<string, Partial<Record<Person, Record<string, number>>>>; notes: Record<string, string>; unmapped: string[] }

/** Converte tudo da 4.5 em memória. Não grava nem altera nada: quem chama decide onde salvar. Mesma entrada, mesma saída. */
export function convert(docs: LegacyDocs, known: Exercise[] = []): Migrated {
  const customs = new Map<string, Exercise>(known.map(e => [e.id, e]));
  setCustom([...customs.values()]);
  const add = (e: Exercise) => { if (!customs.has(e.id)) { customs.set(e.id, e); setCustom([...customs.values()]); } };
  const days: any[] = docs.plan?.type === "plan" && Array.isArray(docs.plan.days) && docs.plan.days.length ? docs.plan.days : legacyDefault();
  const fallback = legacyDefault(), unmapped: string[] = [];
  const workouts: Workout[] = days.map(d => legacyWorkout(d, add));
  const plan: Plan = { id: "principal", name: "Nosso plano", active: true, mode: "sequence", workouts, gest: docs.plan ? !!docs.plan.gest : true };
  const find = (list: any[], day: string, k: string) => { const d = list.find(x => x.id === day); return d && d.ex.find((e: any, i: number) => (e.k ?? String(i)) === k); };

  function logFor(day: string, k: string, p: Person, date: string): Omit<ExLog, "s"> {
    let e = find(days, day, k);
    const replaced = e?.since && date < e.since;
    if (!e || !e[p] || replaced) {
      const o = OLD[`${day}|${k}`], f = find(fallback, day, k);
      e = o?.[p] ? { n: o.n, [p]: { s: "3 × 12", d: "", ...o[p] } } : f?.[p] ? f : replaced ? { n: `${e.n} (versão anterior)`, [p]: { s: "3 × 12", d: "" } } : e || null;
    }
    if (!e) { const n = `Exercício antigo ${day} ${k}`; unmapped.push(`${day}|${k}`); const r = resolveLegacy(n); if (r.created) add(r.ex); return { ex: r.ex.id, n }; }
    const o = e[p] || e.ela || e.ele, r = resolveLegacy(e.n, o.v || ""); if (r.created) add(r.ex);
    const pr = legacyPres(e, { s: "3 × 12", d: "", ...o });
    return { ex: r.ex.id, n: r.ex.name, nk: pr.nk, mu: pr.mu };
  }

  const sessions: Record<string, Session> = {};
  Object.keys(docs).sort().forEach(id => {
    const d = docs[id]; if (!isSession(d)) return;
    const p = d.person as Person, sid = `${d.date}_${d.day}`, w = workouts.find(x => x.id === d.day), fd = fallback.find(x => x.id === d.day);
    const s: Session = sessions[sid] = sessions[sid] || { id: sid, dt: d.date, w: d.day, c: w?.code || (fd ? legacyWorkout(fd).code : "?"), n: w?.title || fd?.title || d.day, kind: "treino", src: "v4", who: {}, sets: {}, lg: {} };
    if (hasOk(d)) s.who[p] = true;
    s.lg[p] = { st: d.startedAt || null, fin: d.finishedAt || null, ua: d.updatedAt || 0, units: d.units || {} };
    const logs: Record<string, ExLog> = {};
    Object.keys(d.sets || {}).forEach(k => {
      const base = logFor(d.day, k, p, d.date), src = d.sets[k] || {}, out: Record<string, SetRec> = {};
      Object.keys(src).forEach(i => { const v = src[i]; if (!v) return; out[i] = { kg: v.kg ?? null, r: v.r ?? null, ok: !!v.ok }; if (v.u) out[i].u = v.u; if (v.at) out[i].at = v.at; if (v.src) out[i].src = v.src; });
      const oks = Object.values(out).filter(v => v.ok), u = d.units?.[k] || oks[oks.length - 1]?.u || "kg";
      logs[k] = { ...base, ...(base.nk ? {} : { u }), s: out };
    });
    s.sets[p] = logs;
    const st = P.map(q => s.lg[q]?.st).filter(Boolean), fi = P.map(q => s.lg[q]?.fin).filter(Boolean);
    if (st.length) s.st = Math.min(...st);
    if (st.length && fi.length) s.dur = Math.max(0, Math.round((Math.max(...fi) - Math.min(...st)) / 1000));
    s.fin = fi.length ? Math.max(...fi) : s.st || Date.parse(d.date + "T12:00:00Z");
  });
  const weights: Migrated["weights"] = {};
  Object.values(docs).filter(isPeso).forEach((d: any) => { const y = d.date.slice(0, 4), a = (weights[y] = weights[y] || {}), b = (a[d.person as Person] = a[d.person as Person] || {}); b[d.date] = +d.kg; });
  const notes: Record<string, string> = {};
  Object.entries(docs.notes?.items || {}).forEach(([key, text]) => {
    if (!text) return; const [day, k, p] = key.split("|"); const id = `${p}~${logFor(day, k, p as Person, "9999").ex}`;
    if (!notes[id]) notes[id] = String(text); else if (!norm(notes[id]).includes(norm(String(text)))) notes[id] += " / " + text;
  });
  return { sessions, plan, customs: [...customs.values()], weights, notes, unmapped };
}

/** Calcula calendário e histórico em ordem cronológica. Só entram sessões com séries concluídas (regra da 4.5). */
export function buildIndexes(sessions: Record<string, Session>) {
  const stats: Record<string, Hist> = {}, cal: Record<string, Record<string, CalEntry>> = {};
  Object.values(sessions).sort((a, b) => a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : (a.st || 0) - (b.st || 0)).forEach(s => {
    const r = derive(s, k => stats[k]); if (!r.entry.who.ela && !r.entry.who.ele) return;
    s.prs = r.prs; s.keys = {}; (cal[s.dt] = cal[s.dt] || {})[s.id] = r.entry;
    Object.keys(r.stats).forEach(k => { s.keys![k] = true; (stats[k] = stats[k] || {})[s.id] = r.stats[k]; });
  });
  return { stats, cal };
}

export interface Totals { treinos: Record<Person, number>; series: Record<Person, number>; recordes: Record<Person, number>; pesagens: Record<Person, number>; reps: Record<Person, number>; carga: Record<Person, number>; notas: number }
const zero = () => ({ ela: 0, ele: 0 });
interface Row { date: string; day: string; p: Person; sets: Record<string, any> }
/** Conta do mesmo jeito dos dois lados. Recorde aqui segue a regra da 4.5 (por exercício dentro de cada dia). */
function count(rows: Row[], pes: { p: Person }[], notas: number, skip: (r: Row, k: string) => boolean): Totals {
  const t: Totals = { treinos: zero(), series: zero(), recordes: zero(), pesagens: zero(), reps: zero(), carga: zero(), notas }, best: Record<string, number> = {};
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).forEach(r => {
    let any = false;
    Object.keys(r.sets).forEach(k => {
      const ok = okOf(r, k); if (!ok.length) return; any = true; t.series[r.p] += ok.length;
      ok.forEach((v: any) => { t.reps[r.p] += v.r || 0; t.carga[r.p] += (v.kg || 0) * (v.r || 0); });
      if (skip(r, k)) return; const wk = ok.filter((v: any) => v.kg != null); if (!wk.length) return;
      const u = wk[wk.length - 1].u || "kg", m = Math.max(...wk.filter((v: any) => (v.u || "kg") === u).map((v: any) => v.kg)), key = `${r.day}|${k}|${r.p}|${u}`;
      if (best[key] != null && m > best[key]) t.recordes[r.p]++; if (best[key] == null || m > best[key]) best[key] = m;
    });
    if (any) t.treinos[r.p]++;
  });
  pes.forEach(x => t.pesagens[x.p]++); P.forEach(p => { t.carga[p] = Math.round(t.carga[p]); });
  return t;
}
export const totalsV4 = (docs: LegacyDocs): Totals => count(
  Object.values(docs).filter(isSession).map((d: any) => ({ date: d.date, day: d.day, p: d.person, sets: d.sets || {} })),
  Object.values(docs).filter(isPeso).map((d: any) => ({ p: d.person })), Object.values(docs.notes?.items || {}).filter(Boolean).length, () => false);
export function totalsV5(sessions: Record<string, Session>, weights: Migrated["weights"], notas: number): Totals {
  const rows: Row[] = [], pes: { p: Person }[] = [];
  Object.values(sessions).filter(s => s.src === "v4").forEach(s => P.forEach(p => { const l = s.sets[p]; if (!l) return; const sets: any = {}; Object.keys(l).forEach(k => { sets[k] = l[k].s; }); rows.push({ date: s.dt, day: s.w, p, sets }); }));
  Object.values(weights).forEach(y => P.forEach(p => Object.keys(y[p] || {}).forEach(() => pes.push({ p }))));
  return count(rows, pes, notas, () => false);
}
export const same = (a: Totals, b: Totals) => JSON.stringify(a) === JSON.stringify(b);
export { getEx };
