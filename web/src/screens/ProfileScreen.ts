import { app, go, applyTheme, pushOn, render as refresh } from "../app";
import { S, status, retry, testMode, couple, close as closeSync } from "../data/syncEngine";
import { metaRepo } from "../data/repositories";
import { prefs } from "../data/localStore";
import { exportJson, exportCsv, pickBackup, restore } from "../data/backup";
import { auth } from "../data/firebaseClient";
import { call, native, shareText } from "../native/bridge";
import { esc, icon, on, seg, toggle, toast, confirm, sheet, head, redraw, sheetOpen } from "../design-system/components/ui";
import { P, who, Person, ddmm, ymd } from "../domain/util";
import { leaveTest } from "./OnboardingScreen";
import { pushWatch, watchInfo } from "../native/watchBridge";

let sec = "";
const SEC: Record<string, [string, () => string]> = {
  casal: ["Código do casal", () => `<span class="num" style="font-size:84px;letter-spacing:.02em">${esc(couple)}</span><p class="sec">Quem tem este código entra no treino de vocês. Só cabem duas pessoas.</p><button class="btn" data-a="code-share">${icon("share")}Enviar o código</button>`],
  nuvem: ["Nuvem", () => { const s = status(); return `<div class="row"><span class="dot ${s.s}"></span><b class="g">${esc(s.text)}</b></div><p class="sec">${s.s === "synced" ? "Tudo o que vocês registraram está salvo." : "Pode treinar normalmente: o que falta sobe sozinho quando a internet voltar."}</p><button class="btn" data-a="sync-now">Sincronizar agora</button>`; }],
  treino: ["Durante o treino", () => { const p = prefs.get(); return `<div class="list">${toggle("pf-autoRest", "Descanso automático", "Começa ao concluir cada série", p.autoRest)}${toggle("pf-sound", "Som no fim do descanso", "", p.sound)}${toggle("pf-vibrate", "Vibração", "Leve na série, dupla no recorde, forte no descanso", p.vibrate)}${P.map(q => toggle("pf-push", `Sugerir subir carga para ${who(q).toLowerCase()}`, q === "ela" && !pushOn("ela") ? "Desligado por causa da gestação" : "", pushOn(q)).replace('data-a="pf-push"', `data-a="pf-push" data-v="${q}"`)).join("")}</div>`; }],
  tema: ["Aparência", () => seg("theme", prefs.get().theme, [["sistema", "Sistema"], ["claro", "Claro"], ["escuro", "Escuro"]])],
  relogio: ["Galaxy Watch", () => `<p class="sec">${watchInfo() || (native() ? "Nenhum treino recebido do relógio ainda." : "O relógio conversa com o app instalado no celular.")}</p><button class="btn" data-a="watch-push">${icon("watch")}Enviar treinos ao relógio</button>`],
  dados: ["Seus dados", () => { const m = metaRepo.mig(); return `<button class="btn" data-a="exp-json">Salvar cópia de segurança</button><button class="btn alt" data-a="exp-csv">Exportar séries em planilha</button><button class="btn alt" data-a="restore">Restaurar de um arquivo</button>${m?.done ? `<p class="md sec">Migrado da 4.5 em ${ddmm(ymd(new Date(m.em)))}: ${m.v4.treinos.ela + m.v4.treinos.ele} treinos e ${m.v4.series.ela + m.v4.series.ele} séries conferidos. Os dados da 4.5 continuam guardados.</p>` : ""}`; }]
};
export function render(): string {
  const p = prefs.get(), s = status(), pr = app.profile || {}, row = (k: string, sub: string) => `<button class="row" data-a="pf-sec" data-v="${k}"><span class="g col" style="gap:1px"><b>${SEC[k][0]}</b><span class="md sec">${sub}</span></span>${icon("next")}</button>`;
  return `<div class="row"><span class="avatar ${pr.role}" style="width:64px;height:64px;font-size:26px">${esc((app.me?.displayName || "?")[0])}</span><div class="g col" style="gap:2px"><h1 class="trunc" style="font-size:24px">${esc(app.me?.displayName || "")}</h1><span class="md sec trunc">${esc(app.me?.email || "")}</span></div></div>
  ${testMode() ? `<section class="col gap8"><p class="banner">Modo de teste: o que fizer aqui não vai para o histórico real.</p><button class="btn" data-a="leave-test">Sair do teste ou usar de verdade</button></section>` : ""}
  <section class="list">${row("casal", esc(couple))}${row("nuvem", esc(s.text))}${row("treino", "Descanso, som, vibração e sugestões")}${row("tema", { sistema: "Segue o celular", claro: "Claro", escuro: "Escuro" }[p.theme])}${row("relogio", "Enviar treinos e ver o último registro")}${row("dados", "Cópia de segurança, planilha e restauração")}</section>
  <button class="btn danger" data-a="signout">Sair da conta</button><p class="sm sec" style="text-align:center">Spotter 5.2</p>`;
}
const both = () => { refresh(); if (sheetOpen()) redraw(); };
const flip = (k: "autoRest" | "sound" | "vibrate") => () => { prefs.set({ [k]: !prefs.get()[k] }); both(); };
on({
  "pf-sec": v => { sec = v; sheet(() => `${head(SEC[sec][0])}${SEC[sec][1]()}`, { key: "pf" }); },
  "leave-test": () => leaveTest(), "code-share": () => shareText(`Entre no nosso casal no Spotter com o código ${couple}`), "sync-now": () => { if (!navigator.onLine) return toast("Sem internet agora. Os dados estão guardados no celular."); retry(); toast("Sincronizando…"); },
  theme: v => { prefs.set({ theme: v as any }); applyTheme(); both(); }, "pf-autoRest": flip("autoRest"), "pf-sound": flip("sound"), "pf-vibrate": flip("vibrate"),
  "pf-push": v => { const n = { ela: pushOn("ela"), ele: pushOn("ele") }; n[v as Person] = !n[v as Person]; prefs.set({ push: n }); both(); },
  "watch-push": () => { pushWatch(true); toast(native() ? "Treinos enviados ao relógio" : "Disponível no app instalado"); },
  "exp-json": async () => { try { toast((await exportJson()) ? "Cópia de segurança salva" : "Nada foi salvo"); } catch { toast("Não consegui montar a cópia. Confira a internet."); } }, "exp-csv": async () => { try { toast((await exportCsv()) ? "Planilha salva" : "Nada foi salvo"); } catch { toast("Não consegui montar a planilha. Confira a internet."); } },
  restore: async () => { try { const b = await pickBackup(); if (!b) return; if (b.casal !== couple) toast("Atenção: este arquivo é de outro código de casal."); const n = Object.keys(b.v5).filter(k => k.startsWith("s~")).length; confirm("Restaurar este arquivo?", `Cópia de ${ddmm(b.em.slice(0, 10))}, com ${n} treinos${b.casal !== couple ? " de OUTRO casal" : ""}. Registros iguais voltam ao que estava no arquivo; os criados depois continuam.`, "Restaurar", async () => { try { await restore(b.v5); toast("Dados restaurados"); } catch { toast("A restauração parou. Confira a internet e tente de novo."); } }); } catch (e: any) { toast(e.message); } },
  signout: () => confirm("Sair da conta?", status().n ? `Há ${status().n} alterações que ainda não subiram. Espere a nuvem ficar verde antes de sair.` : "Os treinos continuam na nuvem. É só entrar de novo.", "Sair", async () => { closeSync(); call("signOut"); try { await auth.signOut(); } catch { } location.reload(); })
});
export { S, go };
