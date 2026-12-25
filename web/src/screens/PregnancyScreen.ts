import { render as refresh, go } from "../app";
import { plansRepo, gestRepo } from "../data/repositories";
import { PHASES, Phase, phaseOf, gestAge, weekStartDate, applyPhase, STOP, designed } from "../domain/pregnancy";
import { getEx } from "../domain/exerciseLibrary";
import { shortTitle, isFit } from "../domain/plan";
import { today, clone, uid, MESES, num } from "../domain/util";
import { esc, icon, on, sheet, head, seg, toast, closeAll, closeSheet, val, redraw } from "../design-system/components/ui";
import { muscleIcon } from "../design-system/components/muscle";

const dia = (d: string) => `${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]}${d.slice(0, 4) !== today().slice(0, 4) ? " de " + d.slice(0, 4) : ""}`;
const cur = () => plansRepo.active().phase || 1;
const ref = () => gestRepo.get();
/** Fase que a semana atual pede, se for mais adiantada que a do treino em uso. */
export const due = (): Phase | null => { const pl = plansRepo.active(), r = ref(); if (!pl.gest || !r) return null; const p = phaseOf(gestAge(r, today()).week); return p.n > cur() ? p : null; };
/** Troca chegando em até 7 dias: dá tempo de mostrar à obstetra. */
const soon = () => { const pl = plansRepo.active(), r = ref(); if (!pl.gest || !r) return null; const p = PHASES.find(x => x.n > cur()); if (!p) return null; const left = p.from * 7 - gestAge(r, today()).total; return left > 0 && left <= 7 ? { p, left } : null; };
/** Aviso único na tela Hoje, só quando há algo a decidir. */
export function gestCard(): string {
  if (!plansRepo.active().gest) return ""; const d = due(), no = !ref(), s = d ? null : soon(); if (!d && !no && !s) return "";
  return `<button class="gcard ela" data-a="gest-go"><span class="g col" style="gap:2px"><b>${no ? "O treino dela por fase está pronto" : d ? "Hora de trocar o treino dela" : `O treino dela muda em ${s!.left} ${s!.left === 1 ? "dia" : "dias"}`}</b><span class="md">${no ? "Informe a semana da gestação para ativar" : d ? `${d.name}. Veja o que muda e ative` : `${s!.p.name}. Mostre à obstetra antes`}</span></span>${icon("next")}</button>`;
}
export function gestView(): string {
  const r = ref(), c = cur();
  if (!r) return `<section class="col gap12 ela"><h2>Com quantas semanas ela está hoje?</h2><p class="sec">Use a idade gestacional do ultrassom ou do cartão do pré-natal. É ela que diz quando trocar o treino.</p>${weekForm(0, 0)}<button class="btn p" data-a="gest-save">Salvar</button></section>${care()}`;
  const a = gestAge(r, today()), now = phaseOf(a.week), nx = PHASES.find(p => p.n > c);
  return `<section class="row ela" style="align-items:flex-end"><span class="num pc huge">${a.week}</span><div class="g col" style="gap:2px;padding-bottom:4px"><h2>semanas${a.day ? ` e ${a.day} ${a.day === 1 ? "dia" : "dias"}` : ""}</h2><span class="md sec">${now.name}</span></div><button class="btn s alt" data-a="gest-week">Ajustar</button></section>
    <section class="rail">${PHASES.map(p => { const st = weekStartDate(r, p.from), on_ = p.n === c, past = p.n < c, opt = !past && !on_; return `<div class="stop ela ${on_ ? "cur" : ""}"><span class="node num" style="font-size:${p.from ? 28 : 18}px">${past ? icon("check", 24) : p.from || "início"}</span><div class="col gap8"><div class="col" style="gap:2px;min-height:64px;justify-content:center"><span class="t-md">${p.name}</span><span class="md sec">${on_ ? "<b>Treino em uso.</b> " : ""}${p.n === 1 ? "Até 13 semanas" : `A partir de ${dia(st)}`}</span></div>${on_ || p.n === nx?.n ? `<p class="md">${p.focus}. ${p.perWeek}.</p>` : ""}${opt ? `<button class="btn s ${p.n === nx?.n ? "p" : "alt"}" style="align-self:flex-start" data-a="gest-see" data-v="${p.n}">Ver o treino</button>` : on_ && p.n > 1 ? `<button class="btn s alt" style="align-self:flex-start" data-a="gest-see" data-v="${p.n}">Rever o treino</button>` : ""}</div></div>`; }).join("")}</section>${care()}`;
}
const weekForm = (w: number, d: number) => `<div class="row"><label class="fld g">Semanas<input class="in" id="gw" inputmode="numeric" maxlength="2" value="${w || ""}" placeholder="Ex.: 12"></label><label class="fld g">Dias<input class="in" id="gd" inputmode="numeric" maxlength="1" value="${w ? d : ""}" placeholder="0 a 6"></label></div>`;
const care = () => `<section class="col gap8"><button class="btn alt" data-a="gest-stop">Quando parar e ligar para a obstetra</button><p class="md sec">Este treino é um guia de bem-estar. Levem cada fase nova para a obstetra liberar ou ajustar antes de começar.</p></section>`;

let seen = 2, wi = 0;
function preview() {
  const pl = plansRepo.active(), p = PHASES[seen - 1], { plan, changes } = applyPhase(pl, seen), w = plan.workouts[Math.min(wi, plan.workouts.length - 1)], c = changes[plan.workouts.indexOf(w)], r = ref(), wk = r ? gestAge(r, today()).week : 0, early = r && wk < p.from, inUse = cur() === seen;
  const list = (inUse ? pl.workouts.find(x => x.id === w.id)! : w).items.filter(i => i.ela);
  return `<div class="col gap12 ela">${head(p.name, p.focus)}</div><ul style="padding-left:18px;margin:0" class="col gap8">${p.why.map(x => `<li>${x}</li>`).join("")}</ul>
    ${seg("gest-w", String(wi), plan.workouts.slice(0, 7).map((x, i) => [String(i), esc(x.code)] as [string, string]))}<div class="col" style="gap:2px"><h2>${esc(shortTitle(w))}</h2><span class="md sec">${list.length} exercícios dela. O treino dele continua igual.</span></div>
    <div class="exl">${list.map(i => `<div class="ela">${muscleIcon(getEx(i.ela!.ex).muscle, 42)}<span class="g col" style="gap:1px"><span class="b">${esc(getEx(i.ela!.ex).name)}</span><span class="md sec">${esc(i.ela!.s)}${i.ela!.mu === "s" ? " segundos" : i.ela!.mu === "m" ? " metros" : ""}${i.ele ? `, junto com ${esc(getEx(i.ele.ex).name.toLowerCase())} dele` : isFit(i.ela) ? ", no descanso dele" : ""}</span></span>${!inUse && c.in_.includes(getEx(i.ela!.ex).name) ? `<span class="tag ela solid">Novo</span>` : ""}</div>`).join("")}</div>
    ${!inUse && c.out.length ? `<p class="md sec">Sai: ${c.out.map(esc).join(", ")}.</p>` : ""}
    ${inUse ? "" : `${early ? `<p class="banner">Pela semana informada, esta fase começa em ${dia(weekStartDate(r!, p.from))}. ${seen === 2 ? "Ela é mais cuidadosa com as posições do que a atual, então dá para adiantar se a obstetra concordar." : "Dá para olhar agora, mas o ideal é ativar só na data."}</p>` : ""}<button class="btn p ela" data-a="gest-on">Ativar o treino desta fase</button><p class="md sec">O plano de antes fica guardado em Trocar plano, Arquivados.</p>`}`;
}
on({
  "gest-go": () => { go("treinos"); import_("gest"); }, "gest-see": v => { seen = +v; wi = 0; sheet(preview); }, "gest-w": v => { wi = +v; redraw(); },
  "gest-week": () => { const a = gestAge(ref()!, today()); sheet(() => `${head("Semana da gestação", "Conforme o ultrassom mais recente")}${weekForm(a.week, a.day)}<button class="btn" data-a="gest-save">Salvar</button>`, { keep: true }); },
  "gest-save": () => { const w = num(val("gw")), d = num(val("gd")) || 0; if (w == null || w < 3 || w > 42 || d > 6) return toast("Confira: de 3 a 42 semanas e de 0 a 6 dias."); gestRepo.set({ d: today(), w: Math.round(w), dd: Math.round(d) }); closeAll(); refresh(); toast("Semana salva"); },
  "gest-stop": () => sheet(() => `${head("Pare o treino e ligue", "Se aparecer qualquer um destes sinais")}<div class="list">${STOP.map(x => `<div class="row b">${x}</div>`).join("")}</div><p class="sec">Se for forte ou não passar, procurem a maternidade ou o SAMU, 192.</p>`),
  "gest-on": () => { const old = plansRepo.active(), { plan } = applyPhase(old, seen); plansRepo.save({ ...clone(old), id: `p-${uid()}`, name: `${old.name} (antes do ${PHASES[seen - 1].short.toLowerCase()})`, active: false, archived: true }); plansRepo.save({ ...plan, phase: seen }); closeAll(); refresh(); toast("Treino dela atualizado. O dele não mudou."); }
});
/* A aba Gestação mora em Treinos; o import circular é resolvido por esta função */
let import_: (s: string) => void = () => { }; export const setOpen = (f: (s: string) => void) => { import_ = f; };
export { designed, closeSheet };
