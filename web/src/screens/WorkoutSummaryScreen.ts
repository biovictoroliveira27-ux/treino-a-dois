import { sessionsRepo, calendarRepo } from "../data/repositories";
import { esc, icon, on, sheet, head, trophy, val, closeSheet, toast, redrawKey } from "../design-system/components/ui";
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
  return `${head("Treino concluído", `${esc(entryTitle(s))} · ${ddmm(s.dt)}`)}<div class="stat"><div><span class="t-lg">${durText(s.dur)}</span><span class="sm sec">duração</span></div><div><span class="t-lg">${countSets(s, "ela") + countSets(s, "ele")}</span><span class="sm sec">séries</span></div><div><span class="t-lg">${(s.prs?.ela?.length || 0) + (s.prs?.ele?.length || 0)}</span><span class="sm sec">recordes</span></div></div>
    ${P.filter(p => countSets(s, p)).map(p => { const vs = versus(s, p); return `<div class="card ${p}" style="background:var(--cs);box-shadow:none"><div class="row between"><b class="pc">${who(p)}</b><span>${plural(countSets(s, p), "série", "séries")}</span></div>${volOf(s, p) ? `<div class="row between"><span class="t-md">${fmt(Math.round(volOf(s, p)))} kg de volume</span><span class="md b">${vs}</span></div>` : ""}${s.hr?.[p] ? `<span class="md row">${icon("heart", 18)}${s.hr[p]!.avg} média · ${s.hr[p]!.max} máx bpm</span>` : ""}</div>`; }).join("")}
    ${pr ? `<div><h3 class="row gap8"><span class="gold">${trophy(22)}</span>Novos recordes</h3><div class="list">${pr}</div></div>` : ""}
    <label class="fld">Observação do treino<textarea class="in" id="sum-note" maxlength="300" placeholder="Como foi?">${esc(s.note || "")}</textarea></label><button class="btn" data-a="sum-ok">Concluir</button><button class="btn alt" data-a="sum-share">${icon("share")}Compartilhar resumo</button>${hr.length ? "" : ""}`;
}
const keep = () => { const s = sessionsRepo.get(id), n = val("sum-note").trim(); if (s && n !== (s.note || "")) sessionsRepo.commit({ ...s, note: n }); };
on({ "sum-ok": () => { keep(); closeSheet(); toast("Treino salvo no calendário"); }, "sum-share": () => { keep(); const s = sessionsRepo.get(id)!; shareText([`${entryTitle(s)} · ${ddmm(s.dt)}`, `${durText(s.dur)} · ${countSets(s, "ela") + countSets(s, "ele")} séries`, ...P.flatMap(p => (s.prs?.[p] || []).map(x => `🏆 ${who(p)}: ${getEx(x.ex).name} ${loadText(x.kg, x.u)}`)), "Spotter · Treino a dois"].join("\n")); } });
export { redrawKey };
