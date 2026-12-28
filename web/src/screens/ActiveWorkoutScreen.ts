import { app, role, render as refresh, pushOn, careful } from "../app";
import { couple, testMode, status } from "../data/syncEngine";
import { ls, prefs } from "../data/localStore";
import { findWorkout, plansRepo, sessionsRepo, statsRepo, liveRepo } from "../data/repositories";
import { Person, P, who, other, today, clock, fmt, num, loadText, muText, restLabel, clone, ddmm, uid } from "../domain/util";
import { Workout, Item, Pres, series, isFit, shortTitle, itemName } from "../domain/plan";
import { Session, okList, countSets, hasSets } from "../domain/session";
import { lastEntry, unpack, bestBefore, suggest, step, entries, maxLoad } from "../domain/progression";
import { getEx, substitutes, videoFor, MUSCLES } from "../domain/exerciseLibrary";
import { esc, rich, icon, on, run, sheet, head, toast, closeSheet, closeAll, $, val, tag, trophy, confirm, redraw } from "../design-system/components/ui";
import { muscleIcon, bodyMap, BACKS } from "../design-system/components/muscle";
import { rest, startRest, addRest, stopRest, onRest } from "../native/restTimerBridge";
import { haptic, unlockAudio } from "../native/haptics";
import { histText } from "./shared";
import { openSummary } from "./WorkoutSummaryScreen";
import { pickExercise } from "./PlansScreen";

type Mode = "both" | Person;
interface Act { sid: string; mode: Mode; idx: number; turn: Person; min: boolean; list: boolean; extra: Record<string, number> }
const key = () => `v5-active-${couple}-${testMode() ? "t" : "r"}`;
let A: Act | null = null, loadedFor = "", draft: Record<string, { kg: number | null; r: number | null }> = {}, seenLive = Date.now();
const save = () => (A ? ls.put(key(), A) : ls.del(key()));
export const active = () => { if (loadedFor !== key()) { loadedFor = key(); A = ls.json(key(), null); draft = {}; } return A; };
export const activeId = () => active()?.sid;
const ses = () => (A ? sessionsRepo.get(A.sid) : undefined);
const persons = (): Person[] => (A!.mode === "both" ? P : [A!.mode as Person]);
const items = (s: Session): Item[] => (s.items || []).filter(it => persons().some(p => it[p]));

export function resume() { if (!active()) return; A!.min = false; save(); refresh(); }
export function startWorkout(w: Workout, mode: Mode) {
  unlockAudio();
  if (active() && ses() && A!.sid !== `${today()}_${w.id}` && hasSets(ses()!)) { A!.min = false; save(); refresh(); return toast("Vocês já têm um treino em andamento. Finalize antes de começar outro."); }
  const id = `${today()}_${w.id}`, s = sessionsRepo.get(id);
  if (!s) sessionsRepo.patch(id, { id, dt: today(), w: w.id, c: w.code, n: w.title, kind: "treino", src: "active", mode: mode === "both" ? "together" : "solo", items: clone(w.items), st: Date.now() });
  A = { sid: id, mode, idx: 0, turn: mode === "both" ? "ela" : mode, min: false, list: false, extra: {} }; loadedFor = key(); draft = {}; seenLive = Date.now();
  const its = items(sessionsRepo.get(id)!), i = its.findIndex(it => persons().some(p => it[p] && !full(it, p))); A.idx = Math.max(0, i); fixTurn(); save(); refresh();
}
const log = (it: Item, p: Person) => ses()?.sets?.[p]?.[it.k];
const nSets = (it: Item, p: Person) => (it[p] ? Math.max(series(it[p]!).n + (A!.extra[`${p}|${it.k}`] || 0), ...Object.keys(log(it, p)?.s || {}).map(i => +i + 1)) : 0);
const doneN = (it: Item, p: Person) => okList(log(it, p)).length;
const full = (it: Item, p: Person) => doneN(it, p) >= nSets(it, p);
const curSet = (it: Item, p: Person) => { for (let i = 0; i < nSets(it, p); i++) if (!log(it, p)?.s?.[i]?.ok) return i; return -1; };
function fixTurn() { const s = ses(); if (!A || !s) return; const it = items(s)[A.idx]; if (!it) return; const c = persons().filter(p => it[p]); if (!c.includes(A.turn)) A.turn = c[0]; if (full(it, A.turn)) { const o = c.find(p => !full(it, p)); if (o) A.turn = o; } }
const unitOf = (it: Item, p: Person) => { const l = log(it, p); if (l?.u) return l.u; const h = lastEntry(statsRepo.hist(p, it[p]!.ex), A!.sid); if (h && h.u !== "nk") return h.u; return getEx(it[p]!.ex).unit === "br" ? "br" : "kg"; };
const dk = (it: Item, p: Person, i: number) => `${p}|${it.k}|${i}`;
/** Valores já preenchidos: o que foi digitado, a série anterior de hoje ou a última vez. */
function values(it: Item, p: Person, i: number) {
  const k = dk(it, p, i); if (draft[k]) return draft[k]; const cur = log(it, p)?.s?.[i]; if (cur) return { kg: cur.kg, r: cur.r };
  const o = it[p]!, u = unitOf(it, p), le = lastEntry(statsRepo.hist(p, o.ex), A!.sid), last = le && (o.nk || le.u === u) ? unpack(le.s) : [], ref = last[i] || last[last.length - 1], prev = i > 0 ? log(it, p)?.s?.[i - 1] : null;
  return { kg: o.nk ? null : prev?.ok && prev.kg != null ? prev.kg : ref?.kg ?? null, r: ref?.r ?? prev?.r ?? (series(o).hi || null) };
}
const hint = (it: Item, p: Person) => { const o = it[p]!; if (o.nk || !pushOn(p)) return null; const le = lastEntry(statsRepo.hist(p, o.ex), A!.sid); if (!le || le.u !== unitOf(it, p)) return null; const { n, hi } = series(o); return suggest({ sets: le.sets, u: le.u }, n, hi); };
const bestToday = (it: Item, p: Person, skip: number) => { const s = ses()!, u = unitOf(it, p); let b: number | null = null; Object.entries(s.sets?.[p] || {}).forEach(([k, l]) => { if (l.ex !== it[p]!.ex) return; Object.entries(l.s || {}).forEach(([i, v]) => { if (v.ok && (v.u || "kg") === u && v.kg != null && !(k === it.k && +i === skip) && (b == null || v.kg > b)) b = v.kg; }); }); return b; };
const progress = () => { const s = ses(); if (!s) return [0, 0]; let a = 0, b = 0; items(s).forEach(it => persons().forEach(p => { if (it[p]) { a += Math.min(doneN(it, p), nSets(it, p)); b += nSets(it, p); } })); return [a, b]; };
const elapsed = () => { const s = ses(); return s?.st ? (Date.now() - s.st) / 1000 : 0; };

/* ---------- Tela: a barra tem dois lados, o treino tem duas metades ---------- */
let prevTurn = "", preH: Record<string, number> = {};
const MODE = { both: "Juntos", ela: "Só ela", ele: "Só ele" };
export function renderWorkout(): string {
  if (!active() || A!.min) return ""; const s = ses();
  if (!s) return status().s === "loading" || status().s === "syncing" ? `<div class="wo"><div class="duo"><div class="skel" style="margin:16px"></div></div></div>` : "";
  const its = items(s); if (A!.idx >= its.length) A!.idx = Math.max(0, its.length - 1); fixTurn(); const [a, b] = progress(), it = its[A!.idx];
  const frac = (x: Item) => { let d = 0, n = 0; persons().forEach(p => { if (x[p]) { d += Math.min(doneN(x, p), nSets(x, p)); n += nSets(x, p); } }); return n ? d / n : 0; };
  return `<div class="wo" role="region" aria-label="Treino em andamento"><div class="wo-top"><button class="ico" data-a="wo-min" aria-label="Minimizar">${icon("down")}</button><button class="g col" style="gap:0;min-height:44px;justify-content:center" data-a="wo-list"><b class="trunc">${A!.list ? esc(shortTitle({ title: s.n })) : `${A!.idx + 1} de ${its.length} exercícios`}</b><span class="md sec"><span id="wo-clock">${clock(elapsed())}</span>, ${a} de ${b} séries</span></button><button class="mode" data-a="wo-modes">${MODE[A!.mode]}${icon("down", 16)}</button><button class="ico" data-a="wo-list" aria-label="${A!.list ? "Voltar ao exercício" : "Ver a lista"}">${icon(A!.list ? "x" : "list")}</button></div>
    <div class="steps" aria-hidden="true">${its.map((x, i) => `<i class="${i === A!.idx ? "cur" : ""}"><b style="width:${frac(x) * 100}%"></b></i>`).join("")}</div>
    ${A!.list ? `<div class="wo-list" id="wo-body">${listView(s, its)}</div><div style="padding:8px 12px calc(10px + env(safe-area-inset-bottom))"><button class="btn" style="background:#F1F6F4;color:#10201C" data-a="wo-finish">Finalizar treino</button></div>` : it ? `<div class="duo" id="duo">${persons().map(p => half(p, it, s, its)).join("")}</div>${foot(it, its)}` : `<div class="wo-list"><p class="empty">Este treino não tem exercícios para ${A!.mode === "ela" ? "ela" : "ele"}. Mude quem está treinando no botão de cima.</p></div>`}</div>`;
}
function foot(it: Item, its: Item[]) { const all = persons().every(p => !it[p] || full(it, p)), last = A!.idx === its.length - 1, nx = its[A!.idx + 1], fin = `data-a="wo-finish"`; return `<div class="wo-foot"><button class="ico" data-a="wo-go" data-v="-1" aria-label="Exercício anterior" ${A!.idx ? "" : "disabled"}>${icon("prev")}</button><button class="btn ${all ? "done" : ""}" ${last ? fin : `data-a="wo-go" data-v="1"`}><span class="trunc">${last ? "Finalizar treino" : `Depois: ${esc(itemName(nx, persons().length === 1 ? persons()[0] : undefined))}`}</span></button><button class="ico" ${last ? fin : `data-a="wo-go" data-v="1"`} aria-label="${last ? "Finalizar" : "Próximo exercício"}">${icon(last ? "check" : "next")}</button></div>`; }
const restBits = (p: Person, more: boolean) => { const r = rest(p); return r ? `<div class="rst pill"><span class="num" data-rest="${p}" aria-label="Descanso">${clock(r.left)}</span>${more ? `<button data-a="rest" data-v="${p}|-15" aria-label="Menos 15 segundos">−15</button>` : ""}<button data-a="rest" data-v="${p}|15" aria-label="Mais 15 segundos">+15</button><button data-a="rest" data-v="${p}|0">Pular</button></div>` : ""; };
const drain = (p: Person) => { const r = rest(p); return `<i class="drain" data-restbar="${p}" style="width:${r ? (r.left / r.total) * 100 : 0}%"></i>`; };
function half(p: Person, it: Item, s: Session, its: Item[]): string {
  const o = it[p], solo = persons().length === 1; if (o && (solo || A!.turn === p)) return onHalf(p, it, s, solo);
  // Metade em espera: descanso, próxima série ou um exercício de encaixe
  const j = !o || full(it, p) ? its.findIndex(x => x !== it && x[p] && isFit(x[p]) && !full(x, p)) : -1, i = o ? curSet(it, p) : -1, v = i >= 0 ? values(it, p, i) : null, u = o ? unitOf(it, p) : "kg";
  const t = !o ? `${who(p)} não faz este` : i < 0 ? "Completo" : esc(getEx(o.ex).name), d = j >= 0 ? `Dá tempo de encaixar ${esc(getEx(its[j][p]!.ex).name)}` : v ? `Série ${i + 1}: ${o!.nk ? `${v.r ?? 0} ${muText(o!.mu)}` : `${loadText(v.kg, u)} × ${v.r ?? 0}`}` : o ? `${doneN(it, p)} séries feitas` : "Descansa ou alonga";
  return `<section class="half off ${p}" data-p="${p}">${drain(p)}<div class="in1"><button class="g col" style="gap:2px;align-self:stretch;justify-content:center" ${j >= 0 ? `data-a="wo-jump" data-v="${j}|${p}"` : o ? `data-a="wo-to" data-v="${p}"` : "disabled"} aria-label="${who(p)}: ${t}. ${d}"><span class="who">${who(p)}</span><h3 class="trunc">${t}</h3><span class="md s2">${d}</span></button>${rest(p) ? restBits(p, false) : j >= 0 ? `<button class="ico" data-a="wo-jump" data-v="${j}|${p}" aria-label="Ir para o encaixe">${icon("next")}</button>` : o && i >= 0 ? `<button class="ico" data-a="wo-to" data-v="${p}" aria-label="Passar a vez para ${who(p)}">${icon("swap")}</button>` : ""}</div></section>`;
}
function onHalf(p: Person, it: Item, s: Session, solo: boolean): string {
  const o = it[p]!, ex = getEx(o.ex), note = statsRepo.note(p, o.ex), h = statsRepo.hist(p, o.ex), le = lastEntry(h, s.id), i = curSet(it, p), n = nSets(it, p), sug = i === 0 ? hint(it, p) : null, u = unitOf(it, p), v = i >= 0 ? values(it, p, i) : null, best = bestBefore(h, u, s.id), pn = other(p), pt = solo ? liveRepo.get()[pn] : null, partner = pt && pt.sid === s.id && Date.now() - pt.at < 18e5 ? pt : null;
  return `<section class="half on ${solo ? "solo" : ""} ${p} turn" data-p="${p}">${drain(p)}<div class="in1" id="wo-body">
    <div class="row" style="min-height:46px"><span class="who g">${solo ? who(p) : `Vez ${p === "ela" ? "dela" : "dele"}`}</span>${restBits(p, solo)}</div>
    ${partner ? `<div class="row gap8" style="background:rgba(0,0,0,.22);border-radius:23px;padding:2px 6px 2px 14px"><span class="g md"><b>${who(pn)}:</b> ${esc(partner.txt)}</span>${["🔥", "💪", "🏆"].map(e => `<button class="ico" style="background:none;font-size:22px" data-a="wo-react" data-v="${e}" aria-label="Enviar ${e}">${e}</button>`).join("")}</div>` : ""}
    <div class="col" style="gap:5px"><h2>${esc(ex.name)}</h2><span class="s2 md">${esc(o.s)}${o.mu === "s" ? " segundos" : o.mu === "m" ? " metros" : ""}, ${o.rest ? `descansa ${restLabel(o.rest)}` : `no descanso ${p === "ela" ? "dele" : "dela"}`}${note ? `. <b>${esc(note)}</b>` : ""}</span><span class="s2 md">${le ? `Última vez, ${ddmm(le.d)}: <b>${histText(le, o.mu)}</b>` : "Primeira vez neste exercício"}</span></div>
    <div class="mid"><div class="row gap8 tools"><button class="ico" data-a="wo-info" aria-label="Como fazer e vídeo">${icon("play", 20)}</button><button class="ico" data-a="wo-swap" aria-label="Trocar exercício">${icon("swap", 20)}</button><button class="ico ${note ? "has" : ""}" style="width:auto;padding:0 16px;border-radius:23px;font-weight:700;font-size:14px" data-a="wo-more">Mais</button>${sug ? `<button class="up" data-a="wo-bump" data-v="${sug.kg}" aria-label="Subir para ${loadText(sug.kg, u)}">${icon("bolt", 18)}Subir: ${loadText(sug.kg, u)}</button>` : ""}</div>
    <div class="setd">${Array.from({ length: n }, (_, j) => { const x = log(it, p)?.s?.[j], ok = !!x?.ok, pr = ok && x!.kg != null && best != null && x!.kg > best && (x!.u || "kg") === u; return `<button class="sd ${ok ? "on" : ""} ${j === i ? "cur" : ""}" data-a="wo-set" data-v="${j}" aria-label="Série ${j + 1}${ok ? ", feita. Toque para corrigir" : j === i ? ", agora" : ""}">${ok ? `${pr ? "★ " : ""}${x!.kg != null ? fmt(x!.kg) + "×" : ""}${fmt(x!.r || 0)}` : j + 1}</button>`; }).join("")}<button class="sd" data-a="wo-extra" aria-label="Adicionar uma série">+</button></div></div>
    ${v ? `<div class="dials ${o.nk ? "one" : ""}">${o.nk ? "" : dial("kg", v.kg, u === "br" ? "barras" : "quilos", step(v.kg, u))}${dial("r", v.r, o.mu === "s" ? "segundos" : o.mu === "m" ? "metros" : "repetições", o.mu === "s" ? 5 : 1)}</div><button class="go" data-a="wo-done">${icon("check", 26)}<span>Série ${i + 1} feita</span></button>` : `<div class="col gap12"><h1 style="font-size:40px">Feito.</h1><button class="go" data-a="${A!.idx === items(s).length - 1 ? "wo-finish" : "wo-go"}" data-v="1">${A!.idx === items(s).length - 1 ? "Finalizar treino" : "Próximo exercício"}</button></div>`}
  </div></section>`;
}
/** O número é o controle: arraste para os lados, use − e + ou toque para abrir o teclado do app.
    O teclado do celular não entra aqui: ele mudava a tela no meio do toque e fechava sozinho. */
const dial = (f: string, v: number | null, l: string, st: number) => `<div class="dial"><div class="z" role="button" data-a="wo-key" data-v="${f}" data-f="${f}" data-st="${st}"><input id="wo-${f}" readonly tabindex="-1" inputmode="none" value="${v == null ? "" : fmt(v)}" placeholder="0" autocomplete="off" aria-label="${l}"><span class="md b">${l}</span></div><div class="pm"><button data-a="wo-step" data-v="${f}|${-st}" aria-label="Menos ${l}">−</button><button data-a="wo-step" data-v="${f}|${st}" aria-label="Mais ${l}">+</button></div></div>`;
let dg: { el: HTMLElement; f: string; st: number; x0: number; v0: number; last: number; moved: boolean } | null = null;
document.addEventListener("pointerdown", e => { const z = (e.target as Element).closest?.<HTMLElement>(".dial .z"); if (!z) return; const f = z.dataset.f!, { it, p, i } = cur(); dg = { el: z, f, st: +z.dataset.st!, x0: e.clientX, v0: (values(it, p, i) as any)[f] || 0, last: 0, moved: false }; });
document.addEventListener("pointermove", e => { if (!dg) return; const dx = e.clientX - dg.x0; if (Math.abs(dx) > 7) dg.moved = true; if (!dg.moved) return; const n = Math.round(dx / 16); dg.el.style.setProperty("--x", dx + "px"); if (n !== dg.last) { dg.last = n; const v = Math.max(0, +(dg.v0 + n * dg.st).toFixed(2)); setDraft(dg.f, v); $("wo-" + dg.f).value = fmt(v); haptic("light"); } }, { passive: true });
let dragEnd = 0; document.addEventListener("pointerup", () => { if (dg?.moved) dragEnd = Date.now(); dg = null; }); document.addEventListener("pointercancel", () => { dg = null; });
/* ---------- Teclado do app: abre por cima e não mexe na tela de trás ---------- */
let K: { it: Item; p: Person; i: number; f: string; txt: string; fresh: boolean; u: string; ru: string } | null = null;
const kTxt = (f: string) => { const v = (values(K!.it, K!.p, K!.i) as any)[f]; return v == null ? "" : fmt(v).replace(/\./g, ""); };
const kShow = (f: string) => (f === K!.f && !K!.fresh ? K!.txt : kTxt(f)) || "0";
/** Só troca os números no lugar; redesenhar a cada tecla perderia toques rápidos. */
function kSync() { if (!K) return; ["kg", "r"].forEach(f => { const b = $("k-" + f); if (b) { b.setAttribute("aria-pressed", String(K!.f === f)); b.firstElementChild!.textContent = kShow(f); } const i = $("wo-" + f); if (i) i.value = f === K!.f && !K!.fresh ? K!.txt : kTxt(f); }); const c = document.querySelector<HTMLButtonElement>('[data-a="k-n"][data-v=","]'); if (c) c.disabled = K.f !== "kg"; }
function keypad() { const k = K!, d = (f: string, l: string) => `<button id="k-${f}" data-a="k-f" data-v="${f}" aria-pressed="${k.f === f}"><span class="num">${kShow(f)}</span><b>${l}</b></button>`; return `${head(`Série ${k.i + 1}`, esc(getEx(k.it[k.p]!.ex).name))}<div class="kp ${k.p}"><div class="kv">${k.u ? d("kg", k.u) : ""}${d("r", k.ru)}</div><div class="kn">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "del"].map(n => `<button data-a="k-n" data-v="${n}" ${n === "," && k.f !== "kg" ? "disabled" : ""} aria-label="${n === "del" ? "Apagar" : n === "," ? "Vírgula" : n}">${n === "del" ? "⌫" : n}</button>`).join("")}</div><button class="btn p ${k.p}" data-a="close">Pronto</button></div>`; }
/** Depois de redesenhar, as metades deslizam do tamanho antigo para o novo. */
export function beforeDraw() { preH = {}; document.querySelectorAll<HTMLElement>("#duo .half").forEach(h => { preH[h.dataset.p!] = h.offsetHeight; }); }
export function afterDraw() {
  const t = A && !A.min && !A.list ? A.turn : ""; if (!t || t === prevTurn || Object.keys(preH).length < 2) { prevTurn = t; return; } prevTurn = t;
  document.querySelectorAll<HTMLElement>("#duo .half").forEach(h => { const to = h.offsetHeight, from = preH[h.dataset.p!]; if (!from || from === to) return; const an = (h as any).animate?.([{ flex: `0 0 ${from}px` }, { flex: `0 0 ${to}px` }], { duration: 320, easing: "cubic-bezier(.3,.9,.3,1)" }); if (an && matchMedia("(prefers-reduced-motion: reduce)").matches) an.finish(); });
}
/** Recorde ocupa a tela por um instante. Toque para fechar. */
function boom(p: Person, kg: number, u: string, name: string, prev: number) { document.getElementById("boom")?.remove(); const d = document.createElement("button"); d.id = "boom"; d.className = "boom"; d.innerHTML = `<h1>Recorde ${p === "ela" ? "dela" : "dele"}</h1><span class="num">${fmt(kg)}</span><h1>${u === "br" ? "barras" : "quilos"}</h1><p class="b">${esc(name)}. Antes, ${loadText(prev, u)}.</p>`; d.onclick = () => d.remove(); document.body.append(d); setTimeout(() => d.remove(), 2200); }

function listView(s: Session, its: Item[]) { return `<h1>${esc(shortTitle({ title: s.n }))}</h1><div class="list">${its.map((it, i) => `<button class="row" data-a="wo-jump" data-v="${i}">${muscleIcon(getEx((it.ele || it.ela)!.ex).muscle, 46)}<span class="g col" style="gap:4px"><span class="b">${i === A!.idx ? "Agora: " : ""}${esc(itemName(it, persons().length === 1 ? persons()[0] : undefined))}</span><span class="row gap8">${persons().filter(p => it[p]).map(p => `<span class="tag ${p} ${full(it, p) ? "solid" : ""}">${who(p)} ${doneN(it, p)}/${nSets(it, p)}</span>`).join("")}${persons().some(p => isFit(it[p])) ? '<span class="md sec">encaixe</span>' : ""}</span></span>${icon("next")}</button>`).join("")}</div>${planNote(s)}`; }
const planNote = (s: Session) => { const n = findWorkout(s.w)?.note; return n ? `<p class="md sec">${rich(n)}</p>` : ""; };
export function miniBar(): string { if (!active() || !A!.min) return ""; const s = ses(); if (!s) return ""; const r = P.map(p => ({ p, r: rest(p) })).filter(x => x.r); return `<button class="mini" data-a="wo-open"><span class="g"><span class="b trunc" style="max-width:100%">Voltar para ${esc(shortTitle({ title: s.n }))}</span><span class="md">${r.length ? r.map(x => `${who(x.p)} descansa <span data-rest="${x.p}">${clock(x.r!.left)}</span>`).join(", ") : `<span id="wo-clock2">${clock(elapsed())}</span> de treino`}</span></span></button>`; }
/** Atualiza só os números, sem redesenhar a tela. */
export function tickUi() { document.querySelectorAll<HTMLElement>("[data-rest]").forEach(e => { const r = rest(e.dataset.rest as Person); if (r) e.textContent = clock(r.left); }); document.querySelectorAll<HTMLElement>("[data-restbar]").forEach(e => { const r = rest(e.dataset.restbar as Person); if (r) e.style.width = (r.left / r.total) * 100 + "%"; }); }
onRest(p => { if (active()) { toast(`Descanso ${p === "ela" ? "dela" : "dele"} acabou`); refresh(); } }, tickUi);
setInterval(() => { if (!A) return; ["wo-clock", "wo-clock2"].forEach(i => { const e = $(i); if (e) e.textContent = clock(elapsed()); }); }, 1000);

const cur = () => { const s = ses()!, it = items(s)[A!.idx], ps = persons().filter(p => it[p]), p = ps.includes(A!.turn) ? A!.turn : ps[0]; return { s, it, p, o: it[p]!, i: curSet(it, p) }; };
const setDraft = (f: string, v: number | null) => { const { it, p, i } = cur(); draft[dk(it, p, i)] = { ...values(it, p, i), [f]: v } as any; };
const writeSet = (it: Item, p: Person, i: number, x: any) => { const o = it[p]!, u = unitOf(it, p); sessionsRepo.patch(A!.sid, { sets: { [p]: { [it.k]: { ex: o.ex, n: getEx(o.ex).name, nk: !!o.nk, mu: o.mu, ...(o.nk ? {} : { u }), s: { [i]: { ...x, at: Date.now(), ...(o.nk ? {} : { u }) } } } } } }); };
const goIdx = (i: number) => { const s = ses()!; A!.idx = Math.max(0, Math.min(items(s).length - 1, i)); A!.list = false; const it = items(s)[A!.idx], c = persons().filter(p => it[p]); A!.turn = c.find(p => !full(it, p)) || c[0]; save(); refresh(); const b = $("wo-body"); if (b) b.scrollTop = 0; };
on({
  "wo-min": () => { A!.min = true; save(); refresh(); }, "wo-open": () => { A!.min = false; save(); refresh(); }, "wo-list": () => { A!.list = !A!.list; save(); refresh(); },
  "wo-mode": v => { closeAll(); const s = ses()!, it = items(s)[A!.idx]; A!.mode = v as Mode; const j = items(s).indexOf(it); A!.idx = j >= 0 ? j : 0; fixTurn(); save(); refresh(); },
  "wo-go": v => goIdx(A!.idx + +v), "wo-jump": v => { const [i, p] = v.split("|"); goIdx(+i); if (p) { A!.turn = p as Person; save(); refresh(); } },
  "wo-to": v => { const { it } = cur(), p = v as Person; if (full(it, p)) return toast(`${who(p)} já completou. Para mais uma série, toque no + dos números.`); A!.turn = p; save(); refresh(); },
  "wo-modes": () => sheet(() => `${head("Quem está treinando?")}<button class="btn" data-a="wo-mode" data-v="both">Os dois</button><div class="row"><button class="btn p ela g" data-a="wo-mode" data-v="ela">Só ela</button><button class="btn p ele g" data-a="wo-mode" data-v="ele">Só ele</button></div><p class="md sec">Dá para mudar no meio do treino, se alguém chegar depois ou sair antes.</p>`),
  "wo-step": v => { const [f, d] = v.split("|"), { it, p, i } = cur(), c = (values(it, p, i) as any)[f] || 0, n = Math.max(0, +(c + +d).toFixed(2)); setDraft(f, n); $("wo-" + f).value = fmt(n); },
  "wo-key": v => { if (Date.now() - dragEnd < 300) return; const { it, p, o, i } = cur(); if (i < 0) return; K = { it, p, i, f: v, txt: "", fresh: true, u: o.nk ? "" : unitOf(it, p) === "br" ? "Barras" : "Quilos", ru: o.mu === "s" ? "Segundos" : o.mu === "m" ? "Metros" : "Repetições" }; sheet(keypad, { key: "teclado" }); },
  "k-f": v => { if (!K) return; K.f = v; K.txt = ""; K.fresh = true; kSync(); },
  "k-n": v => { if (!K) return; const kg = K.f === "kg"; let t = K.fresh && v !== "del" ? "" : K.fresh ? kTxt(K.f) : K.txt; if (v === "del") t = t.slice(0, -1); else if (v === ",") { if (!kg || t.includes(",")) return; t = (t || "0") + ","; } else { const [a, b] = (t + v).split(","); if (a.length > 3 || (b || "").length > 2) return; t = t === "0" ? v : t + v; } K.txt = t; K.fresh = false; const n = num(t.replace(/,$/, "")); draft[dk(K.it, K.p, K.i)] = { ...values(K.it, K.p, K.i), [K.f]: n }; haptic("light"); kSync(); },
  "wo-bump": v => { setDraft("kg", +v); refresh(); },
  "wo-done": () => {
    unlockAudio(); const { s, it, p, o, i } = cur(); if (i < 0) return; const v = values(it, p, i), u = unitOf(it, p); if (!v.r) return toast(o.mu === "s" ? "Informe os segundos feitos." : "Informe as repetições feitas.");
    const hist = bestBefore(statsRepo.hist(p, o.ex), u, s.id), tb = bestToday(it, p, i), pr = !o.nk && v.kg != null && hist != null && v.kg > hist && (tb == null || v.kg > tb);
    writeSet(it, p, i, { kg: o.nk ? null : v.kg, r: v.r, ok: true }); delete draft[dk(it, p, i)]; 
    const nm = getEx(o.ex).name;
    if (pr && pushOn(p)) { haptic("double"); boom(p, v.kg!, u, nm, hist!); } else haptic("light");
    if (prefs.get().autoRest && o.rest > 0) startRest(p, o.rest);
    if (A!.mode !== "both" || p === role()) liveRepo.tell(p, { sid: s.id, txt: pr ? `bateu recorde: ${nm}, ${loadText(v.kg, u)}` : `${nm} · série ${i + 1} de ${nSets(it, p)}`, pr: !!pr });
    const q = other(p); if (persons().includes(q) && it[q] && !full(it, q)) A!.turn = q; save(); refresh();
  },
  "wo-set": v => { const { it, p, o } = cur(), i = +v, x = log(it, p)?.s?.[i]; if (!x?.ok) return; const u = unitOf(it, p); sheet(() => `${head(`Série ${i + 1}`, esc(getEx(o.ex).name))}<div class="row">${o.nk ? "" : `<label class="fld g">Carga (${u === "br" ? "barras" : "kg"})<input class="in" id="fx-kg" inputmode="decimal" value="${x.kg != null ? fmt(x.kg) : ""}"></label>`}<label class="fld g">${muText(o.mu)}<input class="in" id="fx-r" inputmode="numeric" value="${x.r != null ? fmt(x.r) : ""}"></label></div><button class="btn" data-a="fx-save" data-v="${i}">Salvar correção</button><button class="btn danger" data-a="fx-undo" data-v="${i}">Desmarcar esta série</button>`); },
  "fx-save": v => { const { it, p, o } = cur(); writeSet(it, p, +v, { kg: o.nk ? null : num(val("fx-kg")), r: num(val("fx-r")), ok: true }); closeSheet(); refresh(); },
  "fx-undo": v => { const { it, p } = cur(), x = log(it, p)!.s[v]; writeSet(it, p, +v, { kg: x.kg, r: x.r, ok: false }); closeSheet(); refresh(); },
  "wo-extra": () => { const { it, p } = cur(), k = `${p}|${it.k}`; A!.extra[k] = (A!.extra[k] || 0) + 1; save(); refresh(); },
  "wo-unit": () => { const { it, p, o } = cur(), u = unitOf(it, p) === "br" ? "kg" : "br", l = log(it, p), s: any = {}; Object.keys(l?.s || {}).forEach(i => { s[i] = { ...l!.s[i], u }; }); Object.keys(draft).filter(k => k.startsWith(`${p}|${it.k}|`)).forEach(k => delete draft[k]); sessionsRepo.patch(A!.sid, { sets: { [p]: { [it.k]: { ex: o.ex, n: getEx(o.ex).name, nk: false, mu: o.mu, u, ...(Object.keys(s).length ? { s } : {}) } } } }); refresh(); },
  "wo-more": () => { const { it, p, o } = cur(), u = o.nk ? "" : unitOf(it, p), n = statsRepo.note(p, o.ex), r = (a: string, t: string, d: string) => `<button class="row" data-a="wo-sub" data-v="${a}"><span class="g col" style="gap:1px"><b>${t}</b><span class="md sec">${d}</span></span>${icon("next")}</button>`; sheet(() => `${head(esc(getEx(o.ex).name))}<div class="list">${r("wo-note", "Anotação", n ? esc(n) : "Altura do banco, pegada, lembretes")}${r("wo-hist", "Histórico", "Últimas sessões e recorde")}${u ? r("wo-unit", `Registrar em ${u === "br" ? "quilos" : "barras da polia"}`, `Agora está em ${u === "br" ? "barras" : "quilos"}`) : ""}</div>`); },
  "wo-sub": v => { closeSheet(); run(v); },
  "wo-note": () => { const { p, o } = cur(); sheet(() => `${head(`Anotação ${p === "ela" ? "dela" : "dele"}`, esc(getEx(o.ex).name))}<textarea class="in" id="wn" maxlength="300" placeholder="Ex.: banco no furo 3, pegada neutra">${esc(statsRepo.note(p, o.ex))}</textarea><button class="btn" data-a="wn-save">Salvar anotação</button>`, { keep: true }); },
  "wn-save": () => { const { p, o } = cur(); statsRepo.setNote(p, o.ex, val("wn").trim()); closeSheet(); toast("Anotação salva"); refresh(); },
  "wo-info": () => { const { it, p, o } = cur(), ex = getEx(o.ex); sheet(() => `${head(esc(ex.name), `${MUSCLES[ex.muscle]}${ex.sec ? " · " + ex.sec : ""}${ex.equip ? " · " + ex.equip : ""}`)}<div class="row" style="align-items:flex-start;--bm:var(--bg-surface-2)">${bodyMap(BACKS.has(ex.muscle) ? "back" : "front", { load: { [ex.muscle]: 1 }, color: p === "ela" ? "var(--ela-accent)" : "var(--ele-accent)", h: 170 })}<div class="g col gap12"><p style="font-size:18px;font-weight:600;line-height:1.35">${esc(o.t || ex.tip || "Sem instrução ainda.")}</p>${o.t && ex.tip ? `<p class="md sec">${esc(ex.tip)}</p>` : ""}</div></div><a class="btn" href="${esc(it.video || videoFor(ex))}">${icon("play")}Ver vídeo no YouTube</a><button class="btn alt" data-a="ex-edit" data-v="${esc(o.ex)}">${icon("edit", 20)}Editar este exercício</button>${careful(p) ? `<p class="md sec">Plano de gestação: em caso de dor, tontura, sangramento ou falta de ar, pare e fale com a obstetra.</p>` : ""}`); },
  "wo-hist": () => { const { p, o } = cur(), h = statsRepo.hist(p, o.ex), l = entries(h).slice(-5).reverse(), u = l[0]?.u || "kg", b = u === "nk" ? null : bestBefore(h, u), top = l.find(e => maxLoad(e.sets) === b); sheet(() => `${head("Últimas sessões", esc(getEx(o.ex).name))}${b != null ? `<div class="banner"><span class="gold">${trophy(22)}</span><span>Recorde atual: <b>${loadText(b, u)}</b>${top ? ` em ${ddmm(top.d)}` : ""}</span></div>` : ""}${l.length ? `<div class="list">${l.map(e => `<div class="row"><span class="sec" style="width:52px">${ddmm(e.d)}</span><span class="g">${histText(e, o.mu)}</span></div>`).join("")}</div>` : `<p class="empty">Ainda não há registros deste exercício.</p>`}`); },
  "wo-swap": () => { const { p, o } = cur(), c = careful(p), l = substitutes(o.ex, { careful: c }); sheet(() => `${head("Trocar exercício", `Mesmo músculo, ${p === "ela" ? "para ela" : "para ele"}`)}<div class="list">${l.map(e => `<button class="row" data-a="sw-pick" data-v="${e.id}">${muscleIcon(e.muscle, 36)}<span class="g col"><span>${esc(e.name)}</span><span class="md sec">${esc(e.equip)}</span></span>${icon("next")}</button>`).join("")}</div>${c ? `<p class="md sec">Lista filtrada para a gestação. Na dúvida, confirme com a obstetra.</p>` : ""}<button class="btn alt" data-a="sw-lib">Procurar na biblioteca</button>`); },
  "sw-lib": () => { const { p, o } = cur(); pickExercise(id => swapAsk(id), { careful: careful(p), muscle: getEx(o.ex).muscle }); }, "sw-pick": v => swapAsk(v),
  "sw-do": v => { const [id, plan] = v.split("|"); doSwap(id, plan === "1"); },
  "wo-react": e => { liveRepo.react(role(), e); toast("Enviado " + e); haptic("light"); },
  rest: v => { const [p, d] = v.split("|"); if (d === "0") { stopRest(p as Person); refresh(); } else { addRest(p as Person, +d); tickUi(); } },
  "wo-finish": () => { const s = ses()!; if (!hasSets(s)) return confirm("Nenhuma série registrada", "Quer sair deste treino sem salvar?", "Sair sem salvar", () => { sessionsRepo.remove(s); end(); refresh(); }); const [a, b] = progress(); if (a < b) confirm("Finalizar agora?", `Vocês fizeram ${a} de ${b} séries. O que foi feito fica salvo.`, "Finalizar treino", finish, false); else finish(); }
});
function swapAsk(id: string) { sheet(() => `${head(esc(getEx(id).name), "Trocar até quando?")}<button class="btn" data-a="sw-do" data-v="${id}|0">Só hoje</button>${plansRepo.active().workouts.some(w => w.id === ses()?.w) ? `<button class="btn alt" data-a="sw-do" data-v="${id}|1">Atualizar no plano</button>` : ""}`); }
function doSwap(id: string, inPlan: boolean) {
  const { s, it, p, o } = cur(), ex = getEx(id), nk = !(ex.unit === "kg" || ex.unit === "br"), pres: Pres = { ...clone(o), ex: id, nk, mu: (nk ? ex.unit : "reps") as any, t: "" }; delete pres.v; const its = clone(s.items!), j = its.findIndex(x => x.k === it.k), had = okList(log(it, p)).length > 0, solo = !it[other(p)];
  // Séries já feitas no exercício antigo ficam com ele: o novo entra logo depois
  if (had || !solo) { const ni: Item = { k: `t-${uid()}`, n: ex.name, [p]: pres } as any; if (!had) { delete its[j][p]; } else its[j][p] = { ...its[j][p]!, s: `${okList(log(it, p)).length} × ${series(o).lo || 12}` }; its.splice(j + 1, 0, ni); } else its[j] = { k: `t-${uid()}`, n: ex.name, [p]: pres } as any;
  sessionsRepo.patch(s.id, { items: its });
  if (inPlan) { const pl = clone(plansRepo.active()), w = pl.workouts.find(x => x.id === s.w), pi = w?.items.find(x => x[p]?.ex === o.ex); if (pi) { pi[p] = pres; if (!pi[other(p)]) pi.n = ex.name; plansRepo.save(pl); } }
  closeAll(); const ni = items(ses()!).findIndex(x => x[p]?.ex === id); if (ni >= 0) { A!.idx = ni; A!.turn = p; } save(); refresh(); toast(inPlan ? "Trocado hoje e no plano" : "Trocado só hoje");
}
function end() { P.forEach(stopRest); A = null; save(); draft = {}; }
function finish() {
  const s = clone(ses()!), last = Math.max(0, ...P.flatMap(p => Object.values(s.sets?.[p] || {}).flatMap(l => Object.values(l.s || {}).map(x => x.at || 0)))), now = Date.now();
  // Esqueceu o treino aberto? Conta até 15 minutos depois da última série
  const fin = last && now - last > 9e5 ? last : now; sessionsRepo.commit({ ...s, fin, dur: s.st ? Math.round((fin - s.st) / 1000) : 0 }); end(); refresh(); openSummary(s.id);
}
/** Avisos do outro celular: recorde do par e reações. */
export function liveCheck() {
  if (!active()) return; const l = liveRepo.get(), me = role(), q = other(me), t = l[q]; const rc = l.react;
  if (rc && rc.from === q && rc.at > seenLive && Date.now() - rc.at < 6e4) { toast(`${who(q)} mandou ${rc.e}`); haptic("light"); seenLive = Math.max(seenLive, rc.at); }
  if (t?.pr && t.sid === A!.sid && t.at > seenLive && Date.now() - t.at < 6e4 && A!.mode !== "both") { toast(`${who(q)} ${t.txt}!`, "pr"); haptic("light"); seenLive = Math.max(seenLive, t.at); }
}
export function backWorkout() { if (active() && !A!.min) { if (A!.list) { A!.list = false; } else A!.min = true; save(); refresh(); return true; } return false; }
/** Arrastar para o lado troca de exercício. */
let sx = 0, sy = 0; document.addEventListener("touchstart", e => { const t = e.target as HTMLElement; sx = t.closest("#wo-body") && !t.closest("input,.dial,.setd") && !A?.list ? e.touches[0].clientX : 0; sy = e.touches[0].clientY; }, { passive: true });
document.addEventListener("touchend", e => { if (!sx || !A) return; const dx = e.changedTouches[0].clientX - sx, dy = Math.abs(e.changedTouches[0].clientY - sy); if (Math.abs(dx) > 80 && dy < 50) goIdx(A.idx + (dx < 0 ? 1 : -1)); sx = 0; }, { passive: true });
export { tag, countSets, redraw, app };
