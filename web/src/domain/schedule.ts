import { Person, parse } from "./util";
import type { Plan, Workout } from "./plan";
import { Cal, dates, dayEntries } from "./calendar";

export function lastDone(plan: Plan, cal: Cal, before?: string, p?: Person) {
  const ids = new Set(plan.workouts.map(w => w.id)), ds = dates(cal).filter(d => !before || d < before);
  for (let i = ds.length - 1; i >= 0; i--) {
    const es = dayEntries(cal, ds[i]).filter(e => ids.has(e.w) && (!p || e.who[p])).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (es.length) return { date: ds[i], w: es[0].w };
  }
  return null;
}
/** Próximo treino: na sequência, o seguinte ao último feito; em dias fixos, o do dia da semana (ou nenhum). */
export function nextWorkout(plan: Plan, cal: Cal, now: string, p?: Person): Workout | null {
  if (!plan.workouts.length) return null;
  if (plan.mode === "fixed") return plan.workouts.find(w => w.dow === parse(now).getDay()) || null;
  const l = lastDone(plan, cal, undefined, p); if (!l) return plan.workouts[0];
  return plan.workouts[(plan.workouts.findIndex(w => w.id === l.w) + 1) % plan.workouts.length];
}
export function nextFixed(plan: Plan, now: string): Workout | null {
  const d0 = parse(now).getDay();
  for (let i = 1; i <= 7; i++) { const w = plan.workouts.find(x => x.dow === (d0 + i) % 7); if (w) return w; }
  return plan.workouts[0] || null;
}
