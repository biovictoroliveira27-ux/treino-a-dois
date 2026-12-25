import { app, role, render as refresh, pushOn, careful } from "../app";
import { couple, testMode, status } from "../data/syncEngine";
import { ls, prefs } from "../data/localStore";
import { plansRepo, sessionsRepo, statsRepo, liveRepo } from "../data/repositories";
import { Person, P, who, other, today, clock, fmt, num, loadText, muText, restLabel, clone, ddmm, uid } from "../domain/util";
import { Item, Pres, series, isFit, fullTitle, itemName } from "../domain/plan";
import { Session, okList, countSets, hasSets } from "../domain/session";
import { lastEntry, unpack, bestBefore, suggest, step, entries, maxLoad } from "../domain/progression";
import { getEx, substitutes, videoUrl, MUSCLES } from "../domain/exerciseLibrary";
import { esc, rich, icon, on, sheet, head, toast, closeSheet, closeAll, $, val, tag, seg, trophy, confirm, redraw } from "../design-system/components/ui";
import { muscleIcon } from "../design-system/components/muscle";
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

export function startWorkout(wid: string, mode: Mode) {
  unlockAudio(); const w = plansRepo.active().workouts.find(x => x.id === wid); if (!w) return;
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
const bestToday = (it: Item, p: Person, skip: number) => { const s = ses()!, u = unitOf(it, p); let b: number | null = null; Object.entries(s.sets?.[p] || {}).forEach(([k, l]) => { if (l.ex !== it[p]!.ex) return; Object.entries(l.s).forEach(([i, v]) => { if (v.ok && (v.u || "kg") === u && v.kg != null && !(k === it.k && +i === skip) && (b == null || v.kg > b)) b = v.kg; }); }); return b; };
const progress = () => { const s = ses(); if (!s) return [0, 0]; let a = 0, b = 0; items(s).forEach(it => persons().forEach(p => { if (it[p]) { a += Math.min(doneN(it, p), nSets(it, p)); b += nSets(it, p); } })); return [a, b]; };
const elapsed = () => { const s = ses(); return s?.st ? (Date.now() - s.st) / 1000 : 0; };

/* ---------- Tela ---------- */
export function renderWorkout(): string {
  if (!active() || A!.min) return ""; const s = ses();
  if (!s) return status().s === "loading" || status().s === "syncing" ? `<div class="wo"><div class="wo-body"><div class="skel"></div></div></div>` : "";
  const its = items(s); if (A!.idx >= its.length) A!.idx = Math.max(0, its.length - 1); fixTurn(); const [a, b] = progress(), it = its[A!.idx];
  return `<div class="wo" role="region" aria-label="Treino em andamento"><div class="wo-top"><button class="ico no" data-a="wo-min" aria-label="Minimizar">${icon("down")}</button><div class="g col" style="gap:0"><span class="b trunc">${A!.list ? esc(fullTitle({ code: s.c, title: s.n })) : `Exercício ${A!.idx + 1} de ${its.length}`}</span><span class="md sec"><span id="wo-clock">${clock(elapsed())}</span> · ${a}/${b} séries</span></div><button class="btn s alt" data-a="wo-list">${icon(A!.list ? "play" : "list", 18)}${A!.list ? "Guia" : "Lista"}</button></div>
    <div class="wo-bar"><i style="width:${b ? (a / b) * 100 : 0}%"></i></div>
    <div class="wo-body" id="wo-body">${A!.list ? listView(s, its) : it ? guide(it, s, its) : `<div class="empty"><p>Este treino não tem exercícios para ${A!.mode === "ela" ? "ela" : "ele"}.</p></div>`}</div>
    <div class="pills" id="pills">${pills()}</div>
    ${A!.list || !it ? `<div class="wo-foot"><button class="btn" data-a="wo-finish">Finalizar treino</button></div>` : foot(it, its)}</div>`;
}
function foot(it: Item, its: Item[]) { const all = persons().every(p => !it[p] || full(it, p)), last = A!.idx === its.length - 1, nx = its[A!.idx + 1]; return `<div class="wo-foot"><button class="btn alt" style="flex:0 0 60px;padding:0" data-a="wo-go" data-v="-1" aria-label="Exercício anterior" ${A!.idx ? "" : "disabled"}>${icon("prev")}</button><button class="btn ${all ? "" : "alt"}" data-a="${last ? "wo-finish" : "wo-go"}" data-v="1"><span class="trunc">${last ? "Finalizar treino" : `Próximo: ${esc(itemName(nx))}`}</span></button></div>`; }
function guide(it: Item, s: Session, its: Item[]) {
  const ps = persons().filter(p => it[p]), p = ps.includes(A!.turn) ? A!.turn : ps[0], o = it[p]!, ex = getEx(o.ex), note = statsRepo.note(p, o.ex), le = lastEntry(statsRepo.hist(p, o.ex), s.id), i = curSet(it, p), n = nSets(it, p), sug = i === 0 ? hint(it, p) : null, u = unitOf(it, p), v = i >= 0 ? values(it, p, i) : null, hist = bestBefore(statsRepo.hist(p, o.ex), u, s.id);
  const pn = other(p), pt = A!.mode === "both" ? null : liveRepo.get()[pn], partner = pt && pt.sid === s.id && Date.now() - pt.at < 18e5 ? pt : null;
  return `${seg("wo-mode", A!.mode, [["ela", "Só ela"], ["both", "Juntos"], ["ele", "Só ele"]])}
  ${partner ? `<div class="banner ${pn}" style="background:var(--cs)"><span class="g"><b class="pc">${who(pn)}</b> ${esc(partner.txt)}</span>${["🔥", "💪", "🏆"].map(e => `<button class="ico no" style="font-size:24px" data-a="wo-react" data-v="${e}" aria-label="Enviar ${e}">${e}</button>`).join("")}</div>` : ""}${fitBanner(its, it)}
  <section class="turn ${p}"><div class="row between"><span class="tag solid">${ps.length > 1 ? `Vez ${p === "ela" ? "dela" : "dele"}` : `Só ${p}`} · ${i >= 0 ? `Série ${i + 1}/${n}` : "completo"}</span>${ps.length > 1 ? `<button class="btn s alt" data-a="wo-turn">${icon("swap", 18)}Vez ${p === "ela" ? "dele" : "dela"}</button>` : ""}</div>
    <div class="row"><span class="pc">${muscleIcon(ex.muscle, 60, "m")}</span><div class="g col"><h2 style="font-size:20px">${esc(ex.name)}</h2><span class="md sec">${esc(o.s)}${o.nk ? " " + (o.mu === "reps" ? "" : "") : ""} · ${o.rest ? `descanso ${restLabel(o.rest)}` : `no descanso ${p === "ela" ? "dele" : "dela"}`}</span>${note ? `<span class="md trunc">${icon("note", 16).replace("<svg", '<svg style="display:inline;vertical-align:-3px"')} ${esc(note)}</span>` : ""}</div></div>
    <div class="tools"><button class="ico ${note ? "has" : ""}" data-a="wo-note" aria-label="Anotação">${icon("note")}</button><button class="ico" data-a="wo-info" aria-label="Execução e vídeo">${icon("info")}</button><button class="ico" data-a="wo-swap" aria-label="Trocar exercício">${icon("swap")}</button><button class="ico" data-a="wo-hist" aria-label="Histórico">${icon("prog")}</button>${o.nk ? "" : `<button class="btn s alt" style="margin-left:auto" data-a="wo-unit" aria-label="Trocar unidade">${u === "br" ? "barras" : "kg"} ${icon("swap", 16)}</button>`}</div>
    <p class="md sec">${le ? `Última vez (${ddmm(le.d)}): <b style="color:var(--text-primary)">${histText(le, o.mu)}</b>` : "Primeira vez neste exercício. Ajuste a carga e registre."}</p>
    <div class="setdots">${Array.from({ length: n }, (_, j) => { const x = log(it, p)?.s?.[j], ok = !!x?.ok, pr = ok && x!.kg != null && hist != null && x!.kg > hist && (x!.u || "kg") === u; return `<button class="sd ${ok ? "on" : ""} ${j === i ? "cur" : ""}" data-a="wo-set" data-v="${j}" aria-label="Série ${j + 1}${ok ? ", feita. Toque para corrigir" : ""}">${ok ? `<span>${pr ? "🏆 " : ""}${x!.kg != null ? fmt(x!.kg) + "×" : ""}${fmt(x!.r || 0)}${x!.kg == null && o.mu !== "reps" ? muText(o.mu) : ""}</span>` : j + 1}</button>`; }).join("")}<button class="sd" data-a="wo-extra" aria-label="Adicionar uma série">+</button></div>
    ${sug ? `<button class="chip" style="background:var(--gold-surface);color:var(--gold-text);font-weight:600" data-a="wo-bump" data-v="${sug.kg}">${icon("bolt", 18)}Subir para ${loadText(sug.kg, u)} (+${fmt(sug.inc)})</button>` : ""}
    ${v ? `<div class="vals ${o.nk ? "one" : ""}">${o.nk ? "" : stepper("kg", v.kg == null ? "" : fmt(v.kg), u === "br" ? "barras" : "kg", step(v.kg, u))}${stepper("r", v.r == null ? "" : fmt(v.r), o.mu === "s" ? "segundos" : o.mu === "m" ? "metros" : "repetições", o.mu === "s" ? 5 : 1)}</div>
    <button class="btn p" data-a="wo-done">${icon("check")}<span id="wo-lbl">${doneLabel(i, v, o, u)}</span></button>` : `<div class="row ok-t b">${icon("check")}Séries completas${ps.length > 1 && !full(it, pn) ? `. Agora é a vez ${pn === "ela" ? "dela" : "dele"}` : ""}</div>`}
  </section>`;
}
const doneLabel = (i: number, v: any, o: Pres, u: string) => `Concluir série ${i + 1} (${o.nk ? `${v.r ?? 0} ${muText(o.mu)}` : `${loadText(v.kg, u)} × ${v.r ?? 0}`})`;
const wch = (v: string) => `${Math.max(2.1, v.replace(/[,.]/, "").length * 0.98 + (/[,.]/.test(v) ? 0.6 : 0.2)).toFixed(1)}ch`;
const stepper = (f: string, v: string, l: string, st: number) => `<div class="val"><button class="ico" data-a="wo-step" data-v="${f}|${-st}" aria-label="Diminuir ${l}">−</button><label><input id="wo-${f}" data-i="wo-type" data-k="${f}" inputmode="${f === "kg" ? "decimal" : "numeric"}" value="${v}" style="width:${wch(v)};min-width:${wch(v)}" placeholder="–" autocomplete="off" aria-label="${l}"><span class="sm sec">${l}</span></label><button class="ico" data-a="wo-step" data-v="${f}|${st}" aria-label="Aumentar ${l}">+</button></div>`;
function fitBanner(its: Item[], cur: Item) {
  if (A!.mode !== "both") return ""; for (const r of P) { const t = rest(r); if (!t || t.left < 20) continue; const q = other(r), j = its.findIndex(x => x !== cur && x[q] && isFit(x[q]) && !full(x, q)); if (j < 0 || isFit(cur[q]) && !full(cur, q)) continue; if (cur[q] && !full(cur, q)) continue; return `<button class="banner ${q}" style="background:var(--cs)" data-a="wo-jump" data-v="${j}|${q}"><span class="g">No descanso ${r === "ela" ? "dela" : "dele"} (<span data-rest="${r}">${clock(t.left)}</span>): <b>${who(q)} faz ${esc(getEx(its[j][q]!.ex).name)}</b></span><b class="pc">Ir</b></button>`; } return "";
}
function listView(s: Session, its: Item[]) { return `${seg("wo-mode", A!.mode, [["ela", "Só ela"], ["both", "Juntos"], ["ele", "Só ele"]])}<div class="card"><div class="list">${its.map((it, i) => `<button class="row" data-a="wo-jump" data-v="${i}"><span class="${persons().every(p => !it[p] || full(it, p)) ? "ok-t" : "sec"}" style="width:24px">${persons().every(p => !it[p] || full(it, p)) ? icon("check") : i + 1}</span><span class="g col"><span class="${i === A!.idx ? "b" : ""}">${esc(itemName(it, persons().length === 1 ? persons()[0] : undefined))}</span><span class="row gap8">${persons().filter(p => it[p]).map(p => `<span class="tag ${p}">${who(p)} ${doneN(it, p)}/${nSets(it, p)}</span>`).join("")}${persons().some(p => isFit(it[p])) ? '<span class="sm sec">encaixe</span>' : ""}</span></span>${icon("next")}</button>`).join("")}</div></div>${planNote(s)}`; }
const planNote = (s: Session) => { const n = plansRepo.active().workouts.find(w => w.id === s.w)?.note; return n ? `<p class="banner"><span>${rich(n)}</span></p>` : ""; };
const pills = () => P.map(p => ({ p, r: rest(p) })).filter(x => x.r).map(({ p, r }) => `<div class="pill ${p}"><div class="in1"><div class="row gap8"><span class="sm" aria-label="Descanso ${p === "ela" ? "dela" : "dele"}">${who(p)}</span><span class="t" data-rest="${p}">${clock(r!.left)}</span></div><div class="bt"><button data-a="rest" data-v="${p}|-15" aria-label="Menos 15 segundos">−15</button><button data-a="rest" data-v="${p}|15" aria-label="Mais 15 segundos">+15</button><button data-a="rest" data-v="${p}|0">Pular</button></div></div><div class="pb"><i data-restbar="${p}" style="width:${(r!.left / r!.total) * 100}%"></i></div></div>`).join("");
export function miniBar(): string { if (!active() || !A!.min) return ""; const s = ses(); if (!s) return ""; const r = P.map(p => ({ p, r: rest(p) })).filter(x => x.r); return `<button class="mini" data-a="wo-open"><span class="g col" style="gap:0"><span class="b trunc">${esc(fullTitle({ code: s.c, title: s.n }))}</span><span class="md">${r.length ? r.map(x => `Descanso ${x.p === "ela" ? "dela" : "dele"} <span data-rest="${x.p}">${clock(x.r!.left)}</span>`).join(" · ") : `Em andamento · <span id="wo-clock2">${clock(elapsed())}</span>`}</span></span><b>Voltar</b></button>`; }
/** Atualiza só os números, sem redesenhar a tela. */
export function tickUi() { document.querySelectorAll<HTMLElement>("[data-rest]").forEach(e => { const r = rest(e.dataset.rest as Person); if (r) e.textContent = clock(r.left); }); document.querySelectorAll<HTMLElement>("[data-restbar]").forEach(e => { const r = rest(e.dataset.restbar as Person); if (r) e.style.width = (r.left / r.total) * 100 + "%"; }); }
onRest(p => { if (active()) { toast(`Descanso ${p === "ela" ? "dela" : "dele"} acabou`); refresh(); } }, tickUi);
setInterval(() => { if (!A) return; ["wo-clock", "wo-clock2"].forEach(i => { const e = $(i); if (e) e.textContent = clock(elapsed()); }); }, 1000);

const cur = () => { const s = ses()!, it = items(s)[A!.idx], ps = persons().filter(p => it[p]), p = ps.includes(A!.turn) ? A!.turn : ps[0]; return { s, it, p, o: it[p]!, i: curSet(it, p) }; };
const setDraft = (f: string, v: number | null) => { const { it, p, o, i } = cur(), k = dk(it, p, i), d = { ...values(it, p, i), [f]: v } as any; draft[k] = d; const l = $("wo-lbl"); if (l) l.textContent = doneLabel(i, d, o, unitOf(it, p)); };
const writeSet = (it: Item, p: Person, i: number, x: any) => { const o = it[p]!, u = unitOf(it, p); sessionsRepo.patch(A!.sid, { sets: { [p]: { [it.k]: { ex: o.ex, n: getEx(o.ex).name, nk: !!o.nk, mu: o.mu, ...(o.nk ? {} : { u }), s: { [i]: { ...x, at: Date.now(), ...(o.nk ? {} : { u }) } } } } } }); };
const goIdx = (i: number) => { const s = ses()!; A!.idx = Math.max(0, Math.min(items(s).length - 1, i)); A!.list = false; const it = items(s)[A!.idx], c = persons().filter(p => it[p]); A!.turn = c.find(p => !full(it, p)) || c[0]; save(); refresh(); const b = $("wo-body"); if (b) b.scrollTop = 0; };
on({
  "wo-min": () => { A!.min = true; save(); refresh(); }, "wo-open": () => { A!.min = false; save(); refresh(); }, "wo-list": () => { A!.list = !A!.list; save(); refresh(); },
  "wo-mode": v => { const s = ses()!, it = items(s)[A!.idx]; A!.mode = v as Mode; const j = items(s).indexOf(it); A!.idx = j >= 0 ? j : 0; fixTurn(); save(); refresh(); },
  "wo-go": v => goIdx(A!.idx + +v), "wo-jump": v => { const [i, p] = v.split("|"); goIdx(+i); if (p) { A!.turn = p as Person; save(); refresh(); } },
  "wo-turn": () => { A!.turn = other(A!.turn); save(); const { it, p } = cur(); if (full(it, p)) toast(`${who(p)} já completou este exercício`); renderKeepTurn(); },
  "wo-step": v => { const [f, d] = v.split("|"), { it, p, i } = cur(), c = (values(it, p, i) as any)[f] || 0, n = Math.max(0, +(c + +d).toFixed(2)); setDraft(f, n); const e = $("wo-" + f); e.value = fmt(n); e.style.width = e.style.minWidth = wch(e.value); },
  "wo-type": (v, el) => { el.style.width = el.style.minWidth = wch(v); setDraft(el.dataset.k!, num(v)); },
  "wo-bump": v => { setDraft("kg", +v); refresh(); },
  "wo-done": () => {
    unlockAudio(); const { s, it, p, o, i } = cur(); if (i < 0) return; const v = values(it, p, i), u = unitOf(it, p); if (!v.r) return toast(o.mu === "s" ? "Informe os segundos feitos." : "Informe as repetições feitas.");
    const hist = bestBefore(statsRepo.hist(p, o.ex), u, s.id), tb = bestToday(it, p, i), pr = !o.nk && v.kg != null && hist != null && v.kg > hist && (tb == null || v.kg > tb);
    writeSet(it, p, i, { kg: o.nk ? null : v.kg, r: v.r, ok: true }); delete draft[dk(it, p, i)]; (document.activeElement as any)?.blur?.();
    const nm = getEx(o.ex).name;
    if (pr && pushOn(p)) { haptic("double"); toast(`🏆 Novo recorde ${p === "ela" ? "dela" : "dele"}! ${nm}: ${loadText(v.kg, u)}`, "pr"); } else haptic("light");
    if (prefs.get().autoRest && o.rest > 0) startRest(p, o.rest);
    if (A!.mode !== "both" || p === role()) liveRepo.tell(p, { sid: s.id, txt: pr ? `bateu recorde: ${nm}, ${loadText(v.kg, u)}` : `${nm} · série ${i + 1} de ${nSets(it, p)}`, pr: !!pr });
    const q = other(p); if (persons().includes(q) && it[q] && !full(it, q)) A!.turn = q; save(); refresh();
  },
  "wo-set": v => { const { it, p, o } = cur(), i = +v, x = log(it, p)?.s?.[i]; if (!x?.ok) return; const u = unitOf(it, p); sheet(() => `${head(`Série ${i + 1}`, esc(getEx(o.ex).name))}<div class="row">${o.nk ? "" : `<label class="fld g">Carga (${u === "br" ? "barras" : "kg"})<input class="in" id="fx-kg" inputmode="decimal" value="${x.kg != null ? fmt(x.kg) : ""}"></label>`}<label class="fld g">${muText(o.mu)}<input class="in" id="fx-r" inputmode="numeric" value="${x.r != null ? fmt(x.r) : ""}"></label></div><button class="btn" data-a="fx-save" data-v="${i}">Salvar correção</button><button class="btn danger" data-a="fx-undo" data-v="${i}">Desmarcar esta série</button>`); },
  "fx-save": v => { const { it, p, o } = cur(); writeSet(it, p, +v, { kg: o.nk ? null : num(val("fx-kg")), r: num(val("fx-r")), ok: true }); closeSheet(); refresh(); },
  "fx-undo": v => { const { it, p } = cur(), x = log(it, p)!.s[v]; writeSet(it, p, +v, { kg: x.kg, r: x.r, ok: false }); closeSheet(); refresh(); },
  "wo-extra": () => { const { it, p } = cur(), k = `${p}|${it.k}`; A!.extra[k] = (A!.extra[k] || 0) + 1; save(); refresh(); },
  "wo-unit": () => { const { it, p, o } = cur(), u = unitOf(it, p) === "br" ? "kg" : "br", l = log(it, p), s: any = {}; Object.keys(l?.s || {}).forEach(i => { s[i] = { ...l!.s[i], u }; }); Object.keys(draft).filter(k => k.startsWith(`${p}|${it.k}|`)).forEach(k => delete draft[k]); sessionsRepo.patch(A!.sid, { sets: { [p]: { [it.k]: { ex: o.ex, n: getEx(o.ex).name, nk: false, mu: o.mu, u, ...(Object.keys(s).length ? { s } : {}) } } } }); refresh(); },
  "wo-note": () => { const { p, o } = cur(); sheet(() => `${head(`Anotação ${p === "ela" ? "dela" : "dele"}`, esc(getEx(o.ex).name))}<textarea class="in" id="wn" maxlength="300" placeholder="Ex.: banco no furo 3, pegada neutra">${esc(statsRepo.note(p, o.ex))}</textarea><button class="btn" data-a="wn-save">Salvar anotação</button>`, { keep: true }); },
  "wn-save": () => { const { p, o } = cur(); statsRepo.setNote(p, o.ex, val("wn").trim()); closeSheet(); toast("Anotação salva"); refresh(); },
  "wo-info": () => { const { it, p, o } = cur(), ex = getEx(o.ex); sheet(() => `${head(esc(ex.name), `${MUSCLES[ex.muscle]}${ex.sec ? " · " + ex.sec : ""}${ex.equip ? " · " + ex.equip : ""}`)}${o.v ? `<p class="b">${esc(o.v)}</p>` : ""}${o.t ? `<p>${esc(o.t)}</p>` : `<p class="sec">Sem instruções nesta ficha.</p>`}<a class="btn alt" style="text-decoration:none" href="${esc(it.video || videoUrl(ex.name))}">${icon("play")}Ver vídeo no YouTube</a>${careful(p) ? `<p class="md sec">Plano de gestação: em caso de dor, tontura, sangramento ou falta de ar, pare e fale com a obstetra.</p>` : ""}`); },
  "wo-hist": () => { const { p, o } = cur(), h = statsRepo.hist(p, o.ex), l = entries(h).slice(-5).reverse(), u = l[0]?.u || "kg", b = u === "nk" ? null : bestBefore(h, u), top = l.find(e => maxLoad(e.sets) === b); sheet(() => `${head("Últimas sessões", esc(getEx(o.ex).name))}${b != null ? `<div class="banner"><span class="gold">${trophy(22)}</span><span>Recorde atual: <b>${loadText(b, u)}</b>${top ? ` em ${ddmm(top.d)}` : ""}</span></div>` : ""}${l.length ? `<div class="list">${l.map(e => `<div class="row"><span class="sec" style="width:52px">${ddmm(e.d)}</span><span class="g">${histText(e, o.mu)}</span></div>`).join("")}</div>` : `<p class="empty">Ainda não há registros deste exercício.</p>`}`); },
  "wo-swap": () => { const { p, o } = cur(), c = careful(p), l = substitutes(o.ex, { careful: c }); sheet(() => `${head("Trocar exercício", `Mesmo músculo, ${p === "ela" ? "para ela" : "para ele"}`)}<div class="list">${l.map(e => `<button class="row" data-a="sw-pick" data-v="${e.id}">${muscleIcon(e.muscle, 36)}<span class="g col"><span>${esc(e.name)}</span><span class="md sec">${esc(e.equip)}</span></span>${icon("next")}</button>`).join("")}</div>${c ? `<p class="md sec">Lista filtrada para a gestação. Na dúvida, confirme com a obstetra.</p>` : ""}<button class="btn alt" data-a="sw-lib">Procurar na biblioteca</button>`); },
  "sw-lib": () => { const { p } = cur(); pickExercise(id => swapAsk(id), { careful: careful(p) }); }, "sw-pick": v => swapAsk(v),
  "sw-do": v => { const [id, plan] = v.split("|"); doSwap(id, plan === "1"); },
  "wo-react": e => { liveRepo.react(role(), e); toast("Enviado " + e); haptic("light"); },
  rest: v => { const [p, d] = v.split("|"); if (d === "0") { stopRest(p as Person); refresh(); } else { addRest(p as Person, +d); tickUi(); } },
  "wo-finish": () => { const s = ses()!; if (!hasSets(s)) return confirm("Nenhuma série registrada", "Quer sair deste treino sem salvar?", "Sair sem salvar", () => { sessionsRepo.remove(s); end(); refresh(); }); const [a, b] = progress(); if (a < b) confirm("Finalizar agora?", `Vocês fizeram ${a} de ${b} séries. O que foi feito fica salvo.`, "Finalizar treino", finish, false); else finish(); }
});
function renderKeepTurn() { const t = A!.turn, { it } = cur(); refresh(); if (A && full(it, t)) { A.turn = t; } }
function swapAsk(id: string) { sheet(() => `${head(esc(getEx(id).name), "Trocar até quando?")}<button class="btn" data-a="sw-do" data-v="${id}|0">Só hoje</button><button class="btn alt" data-a="sw-do" data-v="${id}|1">Atualizar no plano</button>`); }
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
let sx = 0, sy = 0; document.addEventListener("touchstart", e => { const t = e.target as HTMLElement; sx = t.closest("#wo-body") && !t.closest("input,.seg,.setdots") && !A?.list ? e.touches[0].clientX : 0; sy = e.touches[0].clientY; }, { passive: true });
document.addEventListener("touchend", e => { if (!sx || !A) return; const dx = e.changedTouches[0].clientX - sx, dy = Math.abs(e.changedTouches[0].clientY - sy); if (Math.abs(dx) > 80 && dy < 50) goIdx(A.idx + (dx < 0 ? 1 : -1)); sx = 0; }, { passive: true });
export { tag, countSets, redraw, app };
