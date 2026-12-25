import { Person, P } from "../domain/util";
import { ls, prefs } from "../data/localStore";
import { call } from "./bridge";
import { haptic, beep } from "./haptics";
/** Dois descansos independentes. O alarme nativo cobre a tela bloqueada; aqui fica a contagem visível. */
export interface Rest { end: number; total: number }
const K = "v5-rest";
let t: Partial<Record<Person, Rest>> = ls.json(K, {});
let done: (p: Person) => void = () => { }, tick: () => void = () => { };
export const onRest = (d: typeof done, k: typeof tick) => { done = d; tick = k; };
const save = () => ls.put(K, t);
export const rest = (p: Person) => { const r = t[p]; return r && r.end > Date.now() ? { left: Math.ceil((r.end - Date.now()) / 1000), total: r.total } : null; };
export function startRest(p: Person, sec: number) { if (sec <= 0) return; t[p] = { end: Date.now() + sec * 1000, total: sec }; save(); call("scheduleRest", p, sec); }
export function addRest(p: Person, d: number) { const r = t[p]; if (!r) return; r.end = Math.max(Date.now() + 500, r.end + d * 1000); r.total = Math.max(r.total, Math.ceil((r.end - Date.now()) / 1000)); save(); call("scheduleRest", p, Math.max(1, Math.round((r.end - Date.now()) / 1000))); }
export function stopRest(p: Person) { delete t[p]; save(); call("cancelRest", p); }
setInterval(() => { P.forEach(p => { const r = t[p]; if (r && r.end <= Date.now()) { const late = Date.now() - r.end > 4000; delete t[p]; save(); if (!late && prefs.get()) { haptic("strong"); beep(); } done(p); } }); if (t.ela || t.ele) tick(); }, 250);
