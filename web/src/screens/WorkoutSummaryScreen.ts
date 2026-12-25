import { sessionsRepo, calendarRepo } from "../data/repositories";
import { esc, icon, on, sheet, head, val, closeSheet, toast, redrawKey } from "../design-system/components/ui";
import { countSets, volOf, Session } from "../domain/session";
import { P, who, durText, fmt, ddmm, plural } from "../domain/util";
import { getEx } from "../domain/exerciseLibrary";
import { loadText } from "../domain/util";
import { shareText } from "../native/bridge";
import { prList, entryTitle } from "./shared";

let id = "";
export function openSummary(sid: string) { id = sid; sheet(view, { keep: true, key: "sum" }); }
/** Compara cada pessoa só com ela mesma, na última vez deste treino. */
function versus(s: Session, p: "ela" | "ele") { const cal = calendarRepo.cal(), v = volOf(s, p); if (!v) return ""; const d = Object.keys(cal).filter(x => x < s.dt).sort().reverse().find(x => Object.values(cal[x]).some(e => e.w === s.w && (e.vol?.[p] || 0) > 0)); if (!d) return ""; const o = Object.values(cal[d]).find(e => e.w === s.w)!.vol![p]!; const pc = Math.round((v / o - 1) * 100); return pc === 0 ? `igual a ${ddmm(d)}` : `${pc > 0 ? "+" : "−"}${Math.abs(pc)}% vs ${ddmm(d)}`; }
function view() {
  const s = sessionsRepo.get(id); if (!s) return head("Treino salvo"); const pr = prList(s), hr = P.filter(p => s.hr?.[p]);
  const kg = Math.round(volOf(s, "ela") + volOf(s, "ele")), both = countSets(s, "ela") && countSets(s, "ele"), n = countSets(s, "ela") + countSets(s, "ele");
  return `<div class="col"><span class="b sec">${esc(entryTitle(s))}</span><h1>${kg ? (both ? "Juntos vocês levantaram" : "Você levantou".replace("Você", countSets(s, "ela") ? "Ela" : "Ele")) : "Treino concluído"}</h1></div>
    ${kg ? `<div class="col gap8"><span class="num huge">${fmt(kg)}</span><h2>quilos no total${like(kg)}</h2></div>` : ""}
    <div class="stat"><div><span class="t-lg">${durText(s.dur)}</span><span class="md">de treino</span></div><div><span class="t-lg">${n}</span><span class="md">séries</span></div>${pr ? `<div><span class="t-lg">${(s.prs?.ela?.length || 0) + (s.prs?.ele?.length || 0)}</span><span class="md">recordes</span></div>` : ""}</div>
    <div class="duo2">${P.filter(p => countSets(s, p)).map(p => { const vs = versus(s, p); return `<div class="${p}"><b class="who">${who(p)}</b><span>${plural(countSets(s, p), "série", "séries")}</span>${volOf(s, p) ? `<span class="num">${fmt(Math.round(volOf(s, p)))} kg</span>` : ""}${vs ? `<span class="md">${vs}</span>` : ""}${s.hr?.[p] ? `<span class="md">Coração: ${s.hr[p]!.avg} de média, ${s.hr[p]!.max} no pico</span>` : ""}</div>`; }).join("")}</div>
    ${pr ? `<div class="col gap8"><h2>Recordes de hoje</h2><div class="list">${pr}</div></div>` : ""}
    <label class="fld">Observação<textarea class="in" id="sum-note" maxlength="300" placeholder="Como foi?">${esc(s.note || "")}</textarea></label><button class="btn" data-a="sum-ok">Salvar e fechar</button><button class="btn ghost" data-a="sum-share">${icon("share")}Compartilhar resumo</button>${hr.length ? "" : ""}`;
}
/** Uma comparação para dar dimensão ao número. */
const like = (kg: number) => { const l: [number, string][] = [[10000, "mais que dois elefantes"], [5000, "mais que um elefante"], [2200, "mais que um rinoceronte"], [1400, "mais que um hipopótamo"], [900, "mais que um carro popular"], [450, "mais que um piano de cauda"], [250, "mais que uma moto grande"]]; const x = l.find(([n]) => kg >= n); return x ? `, ${x[1]}` : ""; };
const keep = () => { const s = sessionsRepo.get(id), n = val("sum-note").trim(); if (s && n !== (s.note || "")) sessionsRepo.commit({ ...s, note: n }); };
on({ "sum-ok": () => { keep(); closeSheet(); toast("Treino salvo no calendário"); }, "sum-share": () => { keep(); const s = sessionsRepo.get(id)!; shareText([`${entryTitle(s)} · ${ddmm(s.dt)}`, `${durText(s.dur)} · ${countSets(s, "ela") + countSets(s, "ele")} séries`, ...P.flatMap(p => (s.prs?.[p] || []).map(x => `🏆 ${who(p)}: ${getEx(x.ex).name} ${loadText(x.kg, x.u)}`)), "Spotter · Treino a dois"].join("\n")); } });
export { redrawKey };
