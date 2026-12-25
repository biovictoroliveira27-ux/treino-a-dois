import { app, go, role } from "../app";
import { plansRepo, calendarRepo, goalRepo, statsRepo } from "../data/repositories";
import { nextWorkout, nextFixed, lastDone } from "../domain/schedule";
import { fullTitle, Workout, isFit } from "../domain/plan";
import { today, addDays, weekStart, DIAS, MESES, parse, P, who, cap, ddmm, loadText, Person } from "../domain/util";
import { dayMark, dayEntries, weekCount, streak, milestones, Goal } from "../domain/calendar";
import { allPRs } from "../domain/progression";
import { getEx } from "../domain/exerciseLibrary";
import { esc, icon, on, sheet, head, tag, trophy, empty, toggle, seg, redraw, closeSheet } from "../design-system/components/ui";
import { muscleIcon } from "../design-system/components/muscle";
import { startWorkout } from "./ActiveWorkoutScreen";
import { calGoto } from "./CalendarScreen";

export const goalText = (g: Goal) => g.type === "together" ? `${g.together}× juntos por semana` : g.ela === g.ele ? `${g.ela}× por semana cada um` : `Ela ${g.ela}× e Ele ${g.ele}× por semana`;
const estimate = (w: Workout, ps: Person[]) => { const t = Math.max(...ps.map(p => w.items.reduce((a, it) => { const o = it[p]; return a + (o ? (parseInt(o.s) || 3) * (40 + (isFit(o) ? 0 : o.rest)) : 0); }, 0))); return Math.max(10, Math.round(t / 300) * 5); };
export function render(): string {
  const cal = calendarRepo.cal(), plan = plansRepo.active(), t = today(), g = goalRepo.get(), h = new Date().getHours(), nm = app.me?.displayName?.split(" ")[0] || "";
  const nx = nextWorkout(plan, cal, t), w = nx || nextFixed(plan, t), done = dayEntries(cal, t).filter(e => e.kind === "treino"), last = lastDone(plan, cal), mon = weekStart(t), wk = weekCount(cal, mon), st = streak(cal, g, t);
  const prs = P.flatMap(p => statsRepo.list(p).flatMap(x => allPRs(x.h).map(r => ({ ...r, p, ex: x.ex })))).sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 4);
  const hero = !w ? `<div class="card">${empty("Este plano ainda não tem treinos.", `<button class="btn" data-a="tab" data-v="planos">Montar treinos</button>`)}</div>` : `<section class="hero"><div class="hs">${muscleIcon(getEx((w.items[0]?.ele || w.items[0]?.ela)?.ex || "").muscle, 170, "h")}</div>
    <div class="col"><span class="md sec">${done.length ? `Feito hoje: ${done.map(e => esc(e.c)).join(", ")}. Depois vem` : nx ? (plan.mode === "sequence" ? "Próximo da sequência" : "Treino de hoje") : `Hoje é descanso. Próximo, ${w.dow == null ? "" : DIAS[w.dow]}`}</span><h1 class="xl">${esc(fullTitle(w))}</h1><span class="sec">${esc(w.focus)}</span></div>
    <span class="md sec">${w.items.length} exercícios · cerca de ${estimate(w, P)} min${last ? ` · último em ${ddmm(last.date)}` : ""}</span>
    <button class="btn" data-a="start" data-v="${w.id}|both">${icon("play")}Começar a dois</button>
    <div class="row"><button class="btn ghost" data-a="start" data-v="${w.id}|${role()}">Treinar solo</button><button class="btn ghost" data-a="pick">Outro treino</button></div></section>`;
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const week = `<section class="card"><div class="row between"><h2>Semana do casal</h2><button class="btn s alt" data-a="goal">Meta</button></div>
    <div class="week">${days.map(d => { const m = dayMark(cal, d, "casal"); return `<button class="${d === t ? "now" : ""}" data-a="day" data-v="${d}" ${d > t ? "disabled" : ""} aria-label="${DIAS[parse(d).getDay()]}${m.ela ? ", ela treinou" : ""}${m.ele ? ", ele treinou" : ""}"><span class="sm sec">${cap(DIAS[parse(d).getDay()].slice(0, 3))}</span><span class="ring ${m.ela && m.ele ? "ab" : m.ela ? "a" : m.ele ? "b" : m.extra ? "c" : ""}"></span></button>`; }).join("")}</div>
    ${g.rest?.[mon] ? `<p class="md sec">Semana de descanso: a sequência fica guardada.</p>` : ""}
    ${(g.type === "together" ? [["Juntos", wk.together, g.together, ""]] : P.map(p => [who(p), wk[p], g[p], p])).map(([n, a, b, c]: any) => `<div class="col ${c}"><div class="row between md"><span class="b">${n}</span><span>${a} de ${b}</span></div><div class="bar"><i style="width:${Math.min(100, (a / Math.max(1, b)) * 100)}%${c ? "" : ";background:var(--couple-gold)"}"></i></div></div>`).join("")}
    <p class="md sec">${st.cur ? `${st.cur} ${st.cur === 1 ? "semana seguida" : "semanas seguidas"} na meta · melhor: ${st.best}` : "Batam a meta desta semana para começar uma sequência."}</p></section>`;
  const ms = milestones(cal, g, t), nxt = ms.list.find(m => m.have < m.need);
  return `<div class="col"><h1>${h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}${nm ? ", " + esc(nm) : ""}</h1><span class="sec">${cap(DIAS[parse(t).getDay()])}, ${+t.slice(8)} de ${MESES[+t.slice(5, 7) - 1]}</span></div>${hero}${week}
    <section class="card"><div class="row between"><h2>Últimos recordes</h2></div>${prs.length ? `<div class="list">${prs.map(r => `<div class="row"><span class="gold">${trophy(22)}</span><div class="g col"><span class="trunc">${esc(getEx(r.ex).name)}</span><span class="md sec">${ddmm(r.d)} · antes ${loadText(r.prev, r.u)}</span></div>${tag(r.p)}<b>${loadText(r.kg, r.u)}</b></div>`).join("")}</div>` : empty("Os recordes aparecem a partir do segundo registro de cada exercício.")}</section>
    <button class="card" data-a="goals"><div class="row"><span class="gold">${trophy(28)}</span><div class="g col"><h2>Marcos do casal</h2><span class="md sec">${ms.together} treinos juntos${nxt ? ` · próximo: ${nxt.name.toLowerCase()}` : ""}</span></div>${icon("next")}</div></button>
    <button class="btn alt" data-a="tab" data-v="cal">${icon("cal")}Abrir o calendário</button>`;
}
on({
  start: v => { const [id, m] = v.split("|"); closeSheet(); startWorkout(id, m as any); },
  day: v => { calGoto(v); go("cal"); },
  pick: () => { const pl = plansRepo.active(); sheet(() => `${head("Escolher treino", pl.name)}<div class="list">${pl.workouts.map(w => `<div class="row"><div class="g col"><span class="b">${esc(fullTitle(w))}</span><span class="md sec">${esc(w.focus)}</span></div><button class="btn s alt" data-a="start" data-v="${w.id}|${role()}">Solo</button><button class="btn s" data-a="start" data-v="${w.id}|both">A dois</button></div>`).join("")}</div>`); },
  goal: () => sheet(() => { const g = goalRepo.get(), mon = weekStart(today()), stp = (k: string, l: string, c = "") => `<div class="row ${c}"><span class="g b pc">${l}</span><button class="ico" data-a="goal-n" data-v="${k}|-1" aria-label="Menos">−</button><span class="t-lg" style="min-width:36px;text-align:center">${(g as any)[k]}</span><button class="ico" data-a="goal-n" data-v="${k}|1" aria-label="Mais">+</button></div>`; return `${head("Meta da semana", "Por presença, nunca por carga. Cada um tem a sua.")}${seg("goal-t", g.type, [["each", "Cada um"], ["together", "Juntos"]])}${g.type === "each" ? stp("ela", "Ela", "ela") + stp("ele", "Ele", "ele") : stp("together", "Treinos juntos")}<div class="line"></div>${toggle("goal-rest", "Semana de descanso ou viagem", "Não soma e não quebra a sequência", !!g.rest?.[mon])}<button class="btn" data-a="close">Pronto</button>`; }),
  "goal-t": v => { goalRepo.set({ type: v as any }); redraw(); },
  "goal-n": v => { const [k, d] = v.split("|"); goalRepo.set({ [k]: Math.max(1, Math.min(7, (goalRepo.get() as any)[k] + +d)) } as any); redraw(); },
  "goal-rest": () => { const m = weekStart(today()); goalRepo.restWeek(m, !goalRepo.get().rest?.[m]); redraw(); },
  goals: () => sheet(() => { const m = milestones(calendarRepo.cal(), goalRepo.get(), today()); return `${head("Marcos do casal", "Conquistas por constância, a dois")}<div class="list">${m.list.map(x => `<div class="row"><span class="${x.have >= x.need ? "gold" : "sec"}">${trophy(24)}</span><div class="g col"><span>${x.name}</span><div class="bar"><i style="width:${(x.have / x.need) * 100}%;background:var(--couple-gold)"></i></div></div><span class="md">${x.have}/${x.need}</span></div>`).join("")}</div>`; })
});
