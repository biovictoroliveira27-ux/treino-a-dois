import { app, go, role } from "../app";
import { plansRepo, calendarRepo, goalRepo, findWorkout, bankRepo } from "../data/repositories";
import { nextWorkout, nextFixed } from "../domain/schedule";
import { Workout, shortTitle } from "../domain/plan";
import { minutes, muscleLoad } from "../domain/workoutBank";
import { today, addDays, weekStart, DIAS, MESES, parse, cap } from "../domain/util";
import { dayEntries, trained, weekCount, streak, milestones } from "../domain/calendar";
import { esc, icon, on, sheet, head, trophy, empty, toggle, seg, redraw, closeAll } from "../design-system/components/ui";
import { bodies } from "../design-system/components/muscle";
import { barbell } from "../design-system/components/barbell";
import { ls } from "../data/localStore";
import { startWorkout, active, resume } from "./ActiveWorkoutScreen";
import { calGoto } from "./CalendarScreen";
import { gestCard } from "./PregnancyScreen";

/** Um controle só: ela sozinha, os dois ou ele sozinho. */
export const trio = (id: string, mid = "Começar juntos") => `<div class="trio"><button class="ela" data-a="start" data-v="${id}|ela" aria-label="Só ela treina">Ela</button><button class="both" data-a="start" data-v="${id}|both">${mid}</button><button class="ele" data-a="start" data-v="${id}|ele" aria-label="Só ele treina">Ele</button></div>`;
function poster(w: Workout, line: string) {
  return `<article class="poster">${bodies({ load: muscleLoad(w), color: "#F1F6F4", h: 156 })}<span class="num code ${w.code.length > 2 ? "x3" : w.code.length > 1 ? "x2" : ""}" aria-hidden="true">${esc(w.code)}</span><div class="col" style="margin-top:auto"><span class="sec b">${line}</span><h1>${esc(shortTitle(w))}</h1><span class="sec">${esc(w.focus)}</span></div><button class="row between" style="min-height:44px" data-a="wk-see" data-v="${w.id}"><span class="b">${w.items.length} exercícios, uns ${minutes(w)} min</span>${icon("next", 20)}</button>${trio(w.id)}</article>`;
}
export function render(): string {
  const cal = calendarRepo.cal(), plan = plansRepo.active(), t = today(), g = goalRepo.get(), nm = app.me?.displayName?.split(" ")[0] || "";
  const nx = nextWorkout(plan, cal, t), first = nx || nextFixed(plan, t), done = dayEntries(cal, t).filter(e => e.kind === "treino"), mon = weekStart(t), wk = weekCount(cal, mon), st = streak(cal, g, t);
  const days = (p: "ela" | "ele") => Array.from({ length: 7 }, (_, i) => addDays(mon, i)).filter(d => trained(cal, d, p)).map(d => parse(d).getDay()), dA = days("ela"), dB = days("ele"), gA = g.type === "each" ? g.ela : g.together, gB = g.type === "each" ? g.ele : g.together;
  const k = "v5-anilhas", was = ls.json<any>(k, {}), fresh = { ela: was.w === mon && dA.length > (was.a || 0), ele: was.w === mon && dB.length > (was.b || 0) }; ls.put(k, { w: mon, a: dA.length, b: dB.length });
  const i0 = first ? plan.workouts.findIndex(w => w.id === first.id) : 0, order = plan.workouts.map((_, i) => plan.workouts[(i0 + i) % plan.workouts.length]);
  const line = (w: Workout, i: number) => i === 0 ? (done.length ? `${done.map(e => esc(e.c)).join(", ")} feito. Depois:` : nx ? (plan.mode === "sequence" ? "Próximo treino" : "Hoje é dia de") : `Hoje é descanso. ${w.dow != null ? cap(DIAS[w.dow]) + " tem" : "Depois vem"}`) : plan.mode === "sequence" ? "Mais adiante" : w.dow != null ? cap(DIAS[w.dow]) : "No plano";
  const left = (n: number, m: number) => (n >= m ? "Meta batida" : `Falta${m - n > 1 ? "m" : ""} ${m - n}`);
  return `<section class="col gap8"><div class="row between"><h1 style="font-size:24px">${nm ? `Oi, ${esc(nm)}` : "Oi"}</h1><span class="sec">${DIAS[parse(t).getDay()]}, ${+t.slice(8)} de ${MESES[+t.slice(5, 7) - 1]}</span></div>
    <button class="bleed" style="overflow:hidden;padding:2px 0;width:auto" data-a="goal" aria-label="Semana do casal e meta">${barbell({ ela: dA, ele: dB, goalEla: gA, goalEle: gB, fresh })}</button>
    <div class="sides"><div class="ela col" style="gap:2px"><b class="pc">Ela</b><span class="md">${wk.ela} de ${gA}. ${left(wk.ela, gA)}</span></div><button class="btn s alt" data-a="goal">Meta</button><div class="ele col" style="gap:2px"><b class="pc">Ele</b><span class="md">${wk.ele} de ${gB}. ${left(wk.ele, gB)}</span></div></div>
    ${g.rest?.[mon] ? `<p class="md">Semana de descanso: a sequência fica guardada.</p>` : st.cur ? `<p class="md sec">${st.cur} ${st.cur === 1 ? "semana seguida" : "semanas seguidas"} na meta.</p>` : ""}</section>${gestCard()}
    ${first ? `<section class="deck bleed">${order.map((w, i) => poster(w, line(w, i))).join("")}</section>` : empty("Este plano ainda não tem treinos.", `<button class="btn" data-a="tab" data-v="treinos">Escolher no banco</button>`)}
    <button class="btn alt" data-a="dock-other">Treinar outra coisa hoje</button>`;
}
/** Tudo o que não é o próximo treino mora aqui, a um toque. */
function other_() {
  const pl = plansRepo.active(), w = nextWorkout(pl, calendarRepo.cal(), today()) || nextFixed(pl, today());
  sheet(() => `${head("O que vamos treinar?")}${w ? `<div class="poster" style="min-height:0;border-radius:26px"><div class="col"><span class="sec b">Próximo do plano</span><h1>${esc(shortTitle(w))}</h1></div>${trio(w.id)}</div>` : ""}<div class="col gap8"><h2>Outra ideia</h2><div class="chips w">${[["t20", "Pouco tempo"], ["Superiores", "Superiores"], ["Inferiores", "Inferiores"], ["corpo", "Sem aparelho"], ["halteres", "Só halteres"], ["core", "Core"]].map(([v, n]) => `<button class="chip" data-a="bk-quick" data-v="${v}">${n}</button>`).join("")}</div></div><div class="col gap8"><h2>Do nosso plano</h2><div class="list">${[...pl.workouts.filter(x => x.id !== w?.id), ...bankRepo.mine().slice(0, 3)].map(x => `<button class="row" data-a="wk-see" data-v="${x.id}"><span class="num" style="font-size:34px;width:54px">${esc(x.code)}</span><span class="g b">${esc(shortTitle(x))}</span>${icon("next")}</button>`).join("")}</div></div>`);
}
on({
  start: v => { const [id, m] = v.split("|"); const w = findWorkout(id); if (!w) return; closeAll(); startWorkout(w, m as any); },
  day: v => { calGoto(v); go("cal"); },
  dock: () => (active() ? resume() : other_()), "dock-other": () => (active() ? resume() : other_()),
  goal: () => sheet(() => { const g = goalRepo.get(), mon = weekStart(today()), stp = (k: string, l: string, c = "") => `<div class="row ${c}"><h2 class="g pc">${l}</h2><button class="ico" data-a="goal-n" data-v="${k}|-1" aria-label="Menos">−</button><span class="num" style="font-size:54px;min-width:44px;text-align:center">${(g as any)[k]}</span><button class="ico" data-a="goal-n" data-v="${k}|1" aria-label="Mais">+</button></div>`; return `${head("Meta da semana", "Conta presença, nunca carga.")}${seg("goal-t", g.type, [["each", "Cada um tem a sua"], ["together", "Treinos juntos"]])}${g.type === "each" ? stp("ela", "Ela", "ela") + stp("ele", "Ele", "ele") : stp("together", "Juntos")}${toggle("goal-rest", "Semana de descanso ou viagem", "Não soma e não quebra a sequência", !!g.rest?.[mon])}<button class="btn" data-a="close">Pronto</button>`; }),
  "goal-t": v => { goalRepo.set({ type: v as any }); redraw(); },
  "goal-n": v => { const [k, d] = v.split("|"); goalRepo.set({ [k]: Math.max(1, Math.min(7, (goalRepo.get() as any)[k] + +d)) } as any); redraw(); },
  "goal-rest": () => { const m = weekStart(today()); goalRepo.restWeek(m, !goalRepo.get().rest?.[m]); redraw(); },
  goals: () => sheet(() => { const m = milestones(calendarRepo.cal(), goalRepo.get(), today()); return `${head("Marcos do casal", "Por constância, a dois")}<div class="list">${m.list.map(x => `<div class="row"><span class="${x.have >= x.need ? "gold" : "sec"}">${trophy(26)}</span><div class="g col gap8"><span class="b">${x.name}</span><div class="bar"><i style="width:${(x.have / x.need) * 100}%;background:var(--couple-gold)"></i></div></div><span class="md">${x.have} de ${x.need}</span></div>`).join("")}</div>`; })
});
export { role };
