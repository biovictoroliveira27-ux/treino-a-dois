import { app, render as refresh } from "../app";
import { findWorkout, bankRepo, calendarRepo, goalRepo, plansRepo, sessionsRepo, statsRepo } from "../data/repositories";
import { today, parse, ymd, MESES, DIAS, cap, P, Person, who, durText, fmt, num, uid, clone, ddmm } from "../domain/util";
import { dayMark, range, monthRange, streak, dayEntries, bestMonth, dates } from "../domain/calendar";
import { esc, icon, on, run, sheet, head, chip, trophy, closeSheet, closeAll, confirm, toast, val, redraw, whoTag, empty, redrawKey } from "../design-system/components/ui";
import { Session, ExLog, countSets } from "../domain/session";
import { fullTitle, shortTitle, Workout } from "../domain/plan";
import { getEx } from "../domain/exerciseLibrary";
import { lastEntry, unpack } from "../domain/progression";
import { entryTitle, sessionDetail, prList, sum } from "./shared";

let view: "mes" | "ano" = "mes", ym = today().slice(0, 7), filter: "casal" | Person = "casal";
export function calGoto(d: string) { view = "mes"; ym = d.slice(0, 7); setTimeout(() => openDay(d), 60); }
const shift = (n: number) => { if (view === "ano") { ym = `${+ym.slice(0, 4) + n}-01`; return; } const d = parse(ym + "-01"); ym = ymd(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)).slice(0, 7); };

const half = (m: { ela: boolean; ele: boolean }) => (m.ela && m.ele ? "ab" : m.ela ? "a" : m.ele ? "b" : "");
export function render(): string {
  const cal = calendarRepo.cal(), t = today(), y = ym.slice(0, 4), atEnd = view === "mes" ? ym >= t.slice(0, 7) : y >= t.slice(0, 4);
  return `<div class="col gap12"><div class="row"><div class="g col" style="gap:0"><h1 style="font-size:${view === "mes" ? 38 : 60}px">${view === "mes" ? cap(MESES[+ym.slice(5) - 1]) : y}</h1>${view === "mes" ? `<span class="sec b">${y}</span>` : ""}</div><button class="ico" data-a="cal-go" data-v="-1" aria-label="Anterior">${icon("prev")}</button><button class="ico" data-a="cal-go" data-v="1" aria-label="Próximo" ${atEnd ? "disabled" : ""}>${icon("next")}</button></div>
    <div class="row between"><div class="chips w">${chip("cal-f", "casal", "Casal", filter === "casal")}${chip("cal-f", "ela", "Ela", filter === "ela", "ela")}${chip("cal-f", "ele", "Ele", filter === "ele", "ele")}</div><button class="btn s alt" data-a="cal-view" data-v="${view === "mes" ? "ano" : "mes"}">${view === "mes" ? "Ver o ano" : "Ver o mês"}</button></div></div>${view === "mes" ? month(cal, t) : year(cal, y, t)}`;
}
function month(cal: any, t: string) {
  const [a, b] = monthRange(ym), pad = (parse(a).getDay() + 6) % 7, n = +b.slice(8);
  const cells = Array.from({ length: n }, (_, i) => { const d = `${ym}-${String(i + 1).padStart(2, "0")}`, m = dayMark(cal, d, filter), h = half(m), lab = `${i + 1} de ${MESES[+ym.slice(5) - 1]}${m.ela && m.ele ? ", treinaram juntos" : m.ela ? ", ela treinou" : m.ele ? ", ele treinou" : ""}${m.extra ? ", cardio ou extra" : ""}${m.code ? ", treino " + m.code : ""}${m.pr ? ", com recorde" : ""}`;
    return `<button class="d ${h} ${d === t ? "now" : ""}" data-a="cal-day" data-v="${d}" ${d > t ? "disabled" : ""} aria-label="${lab}"><span class="disc num ${h} ${h ? "on" : ""}">${h ? `<span class="n num">${esc(m.code.slice(0, 4))}</span>` : m.extra ? "♥" : ""}</span><span>${i + 1}</span>${m.pr ? `<span class="pr">${trophy(12)}</span>` : ""}</button>`; }).join("");
  const r = range(cal, a, b), st = streak(cal, goalRepo.get(), t, filter);
  return `<section class="cal">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(x => `<span class="h">${x}</span>`).join("")}${"<span></span>".repeat(pad)}${cells}</section>
    <section class="sides"><div class="col ela"><span class="num pc huge" style="font-size:84px">${r.ela}</span><b class="pc">dias dela</b></div><div class="col" style="align-items:center"><span class="num" style="font-size:54px">${r.together}</span><b>juntos</b></div><div class="col ele"><span class="num pc huge" style="font-size:84px">${r.ele}</span><b class="pc">dias dele</b></div></section>
    <p>${st.cur ? `<b>${st.cur} ${st.cur === 1 ? "semana seguida" : "semanas seguidas"} na meta.</b> A melhor sequência foi de ${st.best}.` : st.best ? `A melhor sequência foi de <b>${st.best} ${st.best === 1 ? "semana" : "semanas"}</b> na meta.` : "Nenhuma semana na meta ainda."}</p>
    <button class="btn alt" data-a="cal-sum">Ver o que foi treinado</button>`;
}
function monthSheet() {
  const cal = calendarRepo.cal(), t = today(), r = range(cal, ...monthRange(ym)), by = Object.values(r.by).sort((x, z) => z.count - x.count), plan = plansRepo.active(), max = Math.max(1, ...by.map(x => x.count));
  const miss = ym === t.slice(0, 7) && r.sessions >= plan.workouts.length ? plan.workouts.filter(w => !r.by[w.id]) : [];
  return `${head(cap(MESES[+ym.slice(5) - 1]), "Quantas vezes cada treino foi feito")}${by.length ? by.map(x => `<div class="row"><span class="num" style="font-size:34px;width:34px">${x.count}</span><div class="g col"><span class="b">${esc(shortTitle({ title: x.n }))}</span><div class="bar"><i style="width:${(x.count / max) * 100}%"></i></div></div></div>`).join("") : empty(ym === t.slice(0, 7) ? "Nenhum treino neste mês. Toque num dia para marcar um que já fizeram." : "Nenhum treino neste mês.")}${miss.length ? `<p class="banner">Ainda não apareceu neste mês: ${miss.map(w => esc(fullTitle(w))).join(", ")}.</p>` : ""}`;
}
function year(cal: any, y: string, t: string) {
  const r = range(cal, y + "-01-01", y + "-12-31"), bm = bestMonth(cal, y), days = filter === "casal" ? r.days : r[filter];
  return `<section class="year">${MESES.map((nm, i) => { const m = `${y}-${String(i + 1).padStart(2, "0")}`, [a, b] = monthRange(m); return `<button class="col gap8" data-a="cal-m" data-v="${m}" ${m > t.slice(0, 7) ? "disabled style='opacity:.45'" : ""}><b class="md">${cap(nm)}</b><span class="mm">${'<i class="z"></i>'.repeat((parse(a).getDay() + 6) % 7)}${Array.from({ length: +b.slice(8) }, (_, j) => { const k = dayMark(cal, `${m}-${String(j + 1).padStart(2, "0")}`, filter); return `<i class="${half(k) || (k.extra ? "x" : "")}"></i>`; }).join("")}</span></button>`; }).join("")}</section>
    <section class="stat"><div><span class="t-lg">${r.sessions}</span><span class="md">treinos</span></div><div><span class="t-lg">${days}</span><span class="md">dias ativos</span></div><div><span class="t-lg">${r.together}</span><span class="md">juntos</span></div></section><p>${bm ? `Mês recorde: <b>${MESES[+bm[0].slice(5) - 1]}</b>, com ${bm[1]} ${bm[1] === 1 ? "dia" : "dias"}.` : "Ainda não há treinos neste ano."}</p>`;
}

/* ---------- Detalhe do dia ---------- */
let cur = "", full: Record<string, Session | null> = {}, openId = "";
export function openDay(d: string) { cur = d; full = {}; openId = ""; const l = calendarRepo.day(d); sheet(daySheet, { key: "day" }); l.forEach(async e => { full[e.id] = await sessionsRepo.load(e.id); redrawKey("day"); }); }
function daySheet() {
  const es = calendarRepo.day(cur), t = `${cap(DIAS[parse(cur).getDay()])}, ${+cur.slice(8)} de ${MESES[+cur.slice(5, 7) - 1]}`;
  return head(t, es.length ? "" : "Nenhum treino registrado") + es.map(e => {
    const s = full[e.id], hr = P.filter(p => s?.hr?.[p]).map(p => `${who(p)} ${s!.hr![p]!.avg} média · ${s!.hr![p]!.max} máx`).join(" / ");
    return `<div class="card"><div class="row"><div class="g col"><h3>${esc(entryTitle(e))}</h3><div class="row wrap">${e.who.ela && e.who.ele ? '<span class="tag solid" style="--c:var(--text-primary);--co:var(--bg-canvas)">Juntos</span>' : `<span class="tag ${e.who.ela ? "ela" : "ele"} solid">Só ${e.who.ela ? "Ela" : "Ele"}</span>`}${sum(e.pr) ? `<span class="tag gold">${trophy(14)}${sum(e.pr)} ${sum(e.pr) === 1 ? "recorde" : "recordes"}</span>` : ""}</div></div></div>
      <div class="stat"><div><span class="b">${durText(e.dur)}</span><span class="sm sec">duração</span></div><div><span class="b">${sum(e.sets) || "–"}</span><span class="sm sec">séries</span></div><div><span class="b">${sum(e.vol) ? fmt(sum(e.vol)) + " kg" : "–"}</span><span class="sm sec">volume</span></div></div>
      ${hr ? `<p class="md row">${icon("heart", 18)}${hr} bpm</p>` : ""}${e.note ? `<p class="md">“${esc(e.note)}”</p>` : ""}
      ${s && sum(e.sets) ? `<button class="btn alt s" data-a="day-open" data-v="${e.id}">${openId === e.id ? "Esconder exercícios" : "Ver exercícios e cargas"}</button>${openId === e.id ? prList(s) + sessionDetail(s) : ""}` : ""}
      ${s === null ? `<p class="md sec">Os detalhes deste treino não estão neste celular. Conecte à internet para ver.</p>` : ""}
      <div class="row gap8">${s && sum(e.sets) ? `<button class="btn s alt g" data-a="sh-open" data-v="${e.id}">${icon("share", 18)}Compartilhar</button>` : ""}<button class="btn s alt ${s && sum(e.sets) ? "g" : ""}" data-a="day-menu" data-v="${e.id}">${icon("edit", 18)}Editar</button></div></div>`;
  }).join("") + `<button class="btn" data-a="day-add">${icon("plus")}${es.length ? "Adicionar outro neste dia" : "Marcar treino neste dia"}</button>`;
}

/* ---------- Check-in rápido, dados do registro e registro completo ---------- */
let f: { id?: string; w: string; who: string; dur: string; note: string } = { w: "", who: "both", dur: "", note: "" };
const keep = () => { f.dur = val("ck-dur"); f.note = val("ck-note"); };
const wOf = (id: string): Workout | undefined => findWorkout(id);
function checkin() {
  const ws = plansRepo.active().workouts, isW = !!wOf(f.w);
  return `${head(f.id ? "Editar registro" : "Marcar treino", ddmm(cur))}${f.id ? "" : `<span class="b">Qual treino?</span><div class="chips w">${ws.map(w => chip("ck-w", w.id, esc(fullTitle(w)), f.w === w.id)).join("")}${bankRepo.mine().slice(0, 6).map(w => chip("ck-w", w.id, esc(w.title), f.w === w.id)).join("")}${chip("ck-w", "cardio", "Cardio", f.w === "cardio")}${chip("ck-w", "livre", "Treino livre", f.w === "livre")}</div>`}
    <span class="b">Quem fez?</span><div class="chips w">${chip("ck-p", "both", "Juntos", f.who === "both")}${chip("ck-p", "ela", "Ela", f.who === "ela", "ela")}${chip("ck-p", "ele", "Ele", f.who === "ele", "ele")}</div>
    <div class="row"><label class="fld g">Duração em minutos (opcional)<input class="in" id="ck-dur" inputmode="numeric" value="${esc(f.dur)}"></label></div><label class="fld">Nota (opcional)<input class="in" id="ck-note" maxlength="200" placeholder="Ex.: treino na academia do hotel" value="${esc(f.note)}"></label>
    <button class="btn" data-a="ck-save" ${f.w ? "" : "disabled"}>${icon("check")}Salvar</button>${!f.id && isW ? `<button class="btn alt" data-a="ck-full">Preencher séries e cargas</button>` : ""}`;
}
const whoMap = (v: string) => ({ ela: v !== "ele", ele: v !== "ela" });
function build(): Session {
  const w = wOf(f.w), kind = w ? "treino" : (f.w as any); let id = `${cur}_${w ? w.id : f.w + "-" + uid()}`; if (calendarRepo.day(cur).some(e => e.id === id) || sessionsRepo.get(id)) id += "-" + uid();
  return { id, dt: cur, w: w ? w.id : f.w, c: w ? w.code : "", n: w ? w.title : f.w === "cardio" ? "Cardio" : "Treino livre", kind, src: "calendar_checkin", who: whoMap(f.who), sets: {}, dur: Math.round((num(f.dur) || 0) * 60), note: f.note.trim(), fin: Date.now(), ...(w ? { items: clone(w.items) } : {}) };
}
let ed: Session | null = null, edNew = false;
const edPersons = () => P.filter(p => ed!.who[p]);
function setsEditor() {
  const s = ed!; const items = s.items || [];
  const rows = (p: Person) => { const keys = new Set([...items.filter(i => i[p]).map(i => i.k), ...Object.keys(s.sets[p] || {})]); return [...keys].map(k => { const it = items.find(i => i.k === k), o = it?.[p], l: any = s.sets[p]?.[k], ex = l?.ex || o?.ex, nk = l ? l.nk : o?.nk, u = l?.u || "kg", n = Math.max(o ? parseInt(o.s) || 3 : 0, ...Object.keys(l?.s || {}).map(x => +x + 1)); if (!ex) return ""; const last = edNew ? lastEntry(statsRepo.hist(p, ex), s.id, s.dt) : null, ls_ = last ? unpack(last.s) : [];
    return `<div class="col gap8"><div class="row between"><span class="b g">${esc(getEx(ex).name)}</span>${nk ? "" : `<button class="btn s alt" data-a="ed-u" data-v="${p}|${k}">${u === "br" ? "barras" : "kg"}</button>`}</div>${Array.from({ length: n }, (_, i) => { const v = l?.s?.[i], id = `${p}|${k}|${i}`, ph = ls_[i] || ls_[ls_.length - 1]; return `<div class="edrow"><span class="md sec">${i + 1}</span>${nk ? "<span></span>" : `<input class="in n" inputmode="decimal" aria-label="Carga" data-i="ed-kg" data-k="${id}" placeholder="${ph?.kg != null ? fmt(ph.kg) : u === "br" ? "barras" : "kg"}" value="${v?.kg != null ? fmt(v.kg) : ""}">`}<input class="in n" inputmode="numeric" aria-label="Repetições" data-i="ed-r" data-k="${id}" placeholder="${ph?.r != null ? fmt(ph.r) : (l?.mu || o?.mu || "reps")}" value="${v?.r != null ? fmt(v.r) : ""}"><button class="ck" data-a="ed-ok" data-v="${id}" aria-pressed="${!!v?.ok}" aria-label="Série feita">${icon("check")}</button></div>`; }).join("")}</div>`; }).join('<div class="line"></div>'); };
  return `${head(edNew ? "Registro completo" : "Editar treino", `${entryTitle(s)} · ${ddmm(s.dt)}`)}<p class="md sec">Marque ✓ nas séries feitas. Série sem ✓ não conta.</p>${edPersons().map(p => `<div class="col gap12 ${p}"><div class="row between"><span class="tag solid">${who(p)}</span><button class="btn s alt" data-a="ed-all" data-v="${p}">Marcar todas</button></div>${rows(p) || `<p class="md sec">Sem exercícios neste treino.</p>`}</div>`).join("")}<button class="btn" data-a="ed-save">${icon("check")}Salvar treino</button><button class="btn ghost" data-a="close">Cancelar</button>`;
}
function slot(v: string) { const [p, k, i] = v.split("|"), s: any = ed!, it: any = (s.items || []).find((x: any) => x.k === k), o = it?.[p]; s.sets[p] = s.sets[p] || {}; const l: ExLog = (s.sets[p][k] = s.sets[p][k] || { ex: o.ex, n: getEx(o.ex).name, nk: !!o.nk, mu: o.mu, ...(o.nk ? {} : { u: lastEntry(statsRepo.hist(p as Person, o.ex))?.u || "kg" }), s: {} }); if (i == null) return { l, set: null as any }; const r = (l.s[i] = l.s[i] || { kg: null, r: null, ok: false }); if (!l.nk) r.u = l.u; return { l, set: r }; }
const fillFrom = (id: string) => { const { set } = slot(id); document.querySelectorAll<HTMLInputElement>(`[data-k="${CSS.escape(id)}"]`).forEach(x => { const v = num(x.value) ?? num(x.placeholder); if (x.dataset.i === "ed-kg") set.kg = v; else set.r = v; }); };

on({
  "cal-m": v => { ym = v; view = "mes"; refresh(); scrollTo(0, 0); }, "cal-view": v => { view = v as any; refresh(); }, "cal-f": v => { filter = v as any; refresh(); }, "cal-go": v => { shift(+v); refresh(); }, "cal-day": v => openDay(v),
  "cal-sum": () => sheet(monthSheet),
  "day-menu": v => { const e = calendarRepo.day(cur).find(x => x.id === v)!, it = (a: string, t: string, d: string, c = "") => `<button class="row ${c}" data-a="day-go" data-v="${a}|${v}"><span class="g col" style="gap:1px"><b>${t}</b><span class="md sec">${d}</span></span>${icon("next")}</button>`; sheet(() => `${head(esc(entryTitle(e)))}<div class="list">${e.kind === "treino" ? it("day-edit", "Séries e cargas", "Corrigir o que foi registrado") + it("day-change", "Qual treino foi", "Marcar outro no lugar deste") : ""}${it("day-info", "Quem, tempo e nota", "Dados do registro")}${it("day-del", "Excluir", "Tira do calendário e dos recordes", "bad")}</div>`); },
  "day-go": v => { const i = v.indexOf("|"); closeSheet(); run(v.slice(0, i), v.slice(i + 1)); },
  "day-open": v => { openId = openId === v ? "" : v; redraw(); },
  "day-add": () => { f = { w: "", who: "both", dur: "", note: "" }; sheet(checkin); },
  "day-info": v => { const e = calendarRepo.day(cur).find(x => x.id === v)!; f = { id: v, w: e.w, who: e.who.ela && e.who.ele ? "both" : e.who.ela ? "ela" : "ele", dur: e.dur ? String(Math.round(e.dur / 60)) : "", note: e.note || "" }; sheet(checkin); },
  "ck-w": v => { keep(); f.w = v; redraw(); }, "ck-p": v => { keep(); f.who = v; redraw(); },
  "ck-save": async () => {
    keep(); if (f.id) { const s = await sessionsRepo.load(f.id); if (!s) return toast("Conecte à internet para editar este treino."); const w = whoMap(f.who); if (P.some(p => !w[p] && countSets(s, p))) return toast("Essa pessoa tem séries registradas. Desmarque as séries em Editar cargas primeiro."); sessionsRepo.commit({ ...s, who: w, dur: Math.round((num(f.dur) || 0) * 60), note: f.note.trim() }, true); full[f.id] = (await sessionsRepo.load(f.id)) as any; closeSheet(); redrawKey("day"); return toast("Registro atualizado"); }
    const s = build(); sessionsRepo.commit(s, true); full[s.id] = s; closeSheet(); redrawKey("day"); toast("Treino marcado no calendário");
  },
  "ck-full": () => { keep(); ed = build(); ed.src = "calendar_full"; edNew = true; closeSheet(); sheet(setsEditor, { keep: true }); },
  "day-edit": async v => { const s = await sessionsRepo.load(v); if (!s) return toast("Conecte à internet para editar este treino."); ed = clone(s); ed.sets = ed.sets || {}; edNew = false; if (!ed.items) ed.items = clone(wOf(ed.w)?.items || []); const used = new Set(P.flatMap(p => Object.keys(ed!.sets[p] || {}))); if (s.src === "v4") ed.items = ed.items.filter(i => used.has(i.k) || !countSets(s, "ela") && !countSets(s, "ele")); sheet(setsEditor, { keep: true }); },
  "ed-kg": (v, el) => { slot(el.dataset.k!).set.kg = num(v); }, "ed-r": (v, el) => { slot(el.dataset.k!).set.r = num(v); },
  "ed-ok": (v, el) => { const { set } = slot(v); if (!set.ok) fillFrom(v); set.ok = !set.ok; const inp = document.querySelectorAll<HTMLInputElement>(`[data-k="${CSS.escape(v)}"]`); inp.forEach(x => { const n = x.dataset.i === "ed-kg" ? set.kg : set.r; if (n != null) x.value = fmt(n); }); el.setAttribute("aria-pressed", String(set.ok)); },
  "ed-all": p => { document.querySelectorAll<HTMLElement>('[data-a="ed-ok"]').forEach(b => { const id = b.dataset.v!; if (id.startsWith(p + "|")) { fillFrom(id); slot(id).set.ok = true; } }); redraw(); },
  "ed-u": v => { const { l } = slot(v); l.u = l.u === "br" ? "kg" : "br"; Object.values(l.s || {}).forEach(x => { x.u = l.u; }); redraw(); },
  "ed-save": async () => { const s = ed!; if (edNew && !P.some(p => countSets(s, p))) return toast("Marque pelo menos uma série feita."); s.fin = s.fin || Date.now(); sessionsRepo.commit(s, true); full[s.id] = (await sessionsRepo.load(s.id)) as any; closeSheet(); redrawKey("day"); toast("Treino salvo"); },
  "day-change": v => sheet(() => `${head("Qual treino foi feito?", "As séries registradas continuam as mesmas")}<div class="list">${plansRepo.active().workouts.map(w => `<button class="row" data-a="day-set" data-v="${v}|${w.id}"><span class="g">${esc(fullTitle(w))}</span>${icon("next")}</button>`).join("")}</div>`),
  "day-set": async v => { const [id, wid] = v.split("|"), s = await sessionsRepo.load(id), w = wOf(wid); if (!s || !w) return toast("Conecte à internet para editar este treino."); const n = { ...s, w: w.id, c: w.code, n: w.title }; sessionsRepo.commit(n, true); full[id] = n; closeSheet(); redrawKey("day"); toast("Treino trocado"); },
  "day-del": v => { const e = calendarRepo.day(cur).find(x => x.id === v)!; confirm("Excluir este registro?", `${entryTitle(e)} de ${ddmm(cur)} sai do calendário, dos recordes e dos gráficos dos dois celulares.`, "Excluir", async () => { const s = await sessionsRepo.load(v); if (!s) return toast("Conecte à internet para excluir este treino."); sessionsRepo.remove(s); redrawKey("day"); toast("Registro excluído"); }); }
});
export { closeAll, app, dates, dayEntries, whoTag };
