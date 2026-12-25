import { call, native } from "./bridge";
import { findWorkout, plansRepo, calendarRepo, sessionsRepo, statsRepo } from "../data/repositories";
import { nextWorkout } from "../domain/schedule";
import { series, fullTitle } from "../domain/plan";
import { getEx } from "../domain/exerciseLibrary";
import { lastEntry, unpack } from "../domain/progression";
import { Session } from "../domain/session";
import { P, today, restLabel, num, Person } from "../domain/util";
import { app, role } from "../app";
import { S } from "../data/syncEngine";
import { ls } from "../data/localStore";

/** Formato lido pelo relógio 2.0 e 3.0: todos os treinos do plano, com o próximo indicado em "today". */
export function snapshot() {
  const plan = plansRepo.active(), nx = nextWorkout(plan, calendarRepo.cal(), today()), d = today();
  const open = sessionsRepo.recent().find(s => s.dt === d && !s.fin && s.kind === "treino");
  return { v: 2, app: 5, date: d, role: role(), updatedAt: Date.now(), today: open?.w || nx?.id || null, days: (open && !plan.workouts.some(w => w.id === open.w) ? [{ id: open.w, code: open.c, title: open.n, focus: "", items: open.items || [] } as any, ...plan.workouts] : plan.workouts).map(w => {
    const s = sessionsRepo.get(`${d}_${w.id}`), items = s?.items || w.items;
    return { id: w.id, chip: w.code, title: fullTitle(w), focus: w.focus, ex: items.map(it => { const x: any = { k: it.k, n: it.ela && it.ele && it.ela.ex === it.ele.ex ? getEx(it.ela.ex).name : it.n };
      P.forEach(p => { const o = it[p]; if (!o) return; const h = statsRepo.hist(p, o.ex), l = lastEntry(h, s?.id), log = s?.sets?.[p]?.[it.k], n = Math.max(series(o).n, ...Object.keys(log?.s || {}).map(i => +i + 1));
        x[p] = { v: getEx(o.ex).name === x.n ? "" : getEx(o.ex).name, s: o.s, d: o.rest ? restLabel(o.rest) : "no descanso do par", t: (o.t || "").slice(0, 240), nk: o.nk, mu: o.mu, u: o.nk ? "" : log?.u || (l?.u === "br" ? "br" : "kg"), rest: o.rest, hi: series(o).hi, sets: Array.from({ length: n }, (_, i) => { const v = log?.s?.[i]; return v ? { kg: v.kg ?? null, r: v.r ?? null, ok: !!v.ok } : null; }), last: l ? unpack(l.s) : [], ld: l?.d || "" }; });
      return x; }) };
  }) };
}
let lastKey = "", tm: any;
export function pushWatch(force = false) { if (!native() || !app.me || !S.ready) return; clearTimeout(tm); tm = setTimeout(() => { const s = snapshot(), k = JSON.stringify({ ...s, updatedAt: 0 }); if (!force && k === lastKey) return; lastKey = k; call("pushWatch", JSON.stringify(s)); }, force ? 60 : 900); }

/** Série ou frequência cardíaca vinda do relógio. Pode ser de um dia anterior, se ele ficou longe do celular. */
export function applyLog(l: any) {
  const p = l?.p as Person; if (!l || !P.includes(p) || !/^\d{4}-\d\d-\d\d$/.test(l.date || "") || l.date > today()) return;
  const w = findWorkout(l.day); if (!w) return;
  const id = `${l.date}_${w.id}`, s = sessionsRepo.get(id) as Session | undefined, patch: any = {};
  if (!s) Object.assign(patch, { id, dt: l.date, w: w.id, c: w.code, n: w.title, kind: "treino", src: "watch", items: w.items, st: l.at || Date.now() });
  if (l.hr?.avg) { const o = s?.hr?.[p]; patch.hr = { [p]: { avg: Math.round(l.hr.avg), max: Math.max(Math.round(l.hr.max), o?.max || 0) } }; }
  if (l.k != null && l.s != null) {
    const it = (s?.items || w.items).find(x => x.k === l.k), o = it?.[p]; if (!o) return;
    const cur = s?.sets?.[p]?.[l.k]?.s?.[l.s]; if (cur?.at && l.at && cur.at > l.at) return;
    const u = l.u === "br" ? "br" : "kg"; patch.sets = { [p]: { [l.k]: { ex: o.ex, n: getEx(o.ex).name, nk: !!o.nk, mu: o.mu, ...(o.nk ? {} : { u }), s: { [l.s]: { kg: o.nk ? null : num(l.kg), r: num(l.r), ok: !!l.ok, at: l.at || Date.now(), src: "relogio", ...(o.nk ? {} : { u }) } } } } };
  }
  sessionsRepo.patch(id, patch); ls.set("v5-watch", String(Date.now()));
}
export const watchInfo = () => { const t = +(ls.get("v5-watch") || 0); return t ? `Último registro recebido do relógio: ${new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : ""; };
/** Busca a fila guardada pelo celular. Só depois de os treinos estarem carregados, para não duplicar sessão. */
export function drainWatch() { if (!native() || !S.ready || !S.readyS) return; try { const q = JSON.parse(call("takeWatchQueue") || "[]"); q.sort((a: any, b: any) => (a.at || 0) - (b.at || 0)).forEach(applyLog); } catch { } }
Object.assign(window, { onWatchLog: (j: string) => { try { applyLog(JSON.parse(j)); } catch { } }, onWatchQueue: () => drainWatch(), onWatchRefresh: () => pushWatch(true) });
