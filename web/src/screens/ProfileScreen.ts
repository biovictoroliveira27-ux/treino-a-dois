import { app, go, applyTheme, pushOn, render as refresh } from "../app";
import { S, status, retry, testMode, couple, close as closeSync } from "../data/syncEngine";
import { metaRepo } from "../data/repositories";
import { prefs } from "../data/localStore";
import { exportJson, exportCsv, pickBackup, restore } from "../data/backup";
import { auth } from "../data/firebaseClient";
import { call, native, shareText } from "../native/bridge";
import { esc, icon, on, seg, toggle, toast, confirm } from "../design-system/components/ui";
import { P, who, Person, ddmm, ymd } from "../domain/util";
import { leaveTest } from "./OnboardingScreen";
import { pushWatch, watchInfo } from "../native/watchBridge";

export function render(): string {
  const p = prefs.get(), s = status(), pr = app.profile || {}, m = metaRepo.mig(), w = watchInfo();
  return `<div class="row"><button class="ico" data-a="tab" data-v="hoje" aria-label="Voltar">${icon("prev")}</button><h1 class="g">Perfil</h1></div>
  ${testMode() ? `<section class="card"><span class="tag gold">Modo de teste</span><p class="md">Você está numa cópia dos seus dados. O que fizer aqui não vai para o histórico real, nem para a 4.5.</p><button class="btn" data-a="leave-test">Sair do teste ou usar de verdade</button></section>` : ""}
  <section class="card"><div class="row"><span class="avatar ${pr.role}">${esc((app.me?.displayName || "?")[0])}</span><div class="g col"><h2 class="trunc">${esc(app.me?.displayName || "")}</h2><span class="md sec trunc">${esc(app.me?.email || "")} · ${who(pr.role)}</span></div></div><div class="line"></div><div class="row"><div class="g col"><span class="md sec">Código do casal</span><span class="t-lg" style="letter-spacing:.1em">${esc(couple)}</span></div><button class="btn s alt" data-a="code-share">${icon("share", 18)}Enviar</button></div></section>
  <section class="card"><h2>Nuvem</h2><div class="row"><span class="dot ${s.s}"></span><span class="g">${esc(s.text)}</span></div><p class="md sec">${s.s === "synced" ? "Tudo o que vocês registraram está salvo nos dois celulares." : "Pode treinar normalmente: o que falta sobe sozinho quando a internet voltar."}</p><button class="btn alt" data-a="sync-now">Sincronizar agora</button></section>
  <section class="card"><h2>Aparência</h2>${seg("theme", p.theme, [["sistema", "Sistema"], ["claro", "Claro"], ["escuro", "Escuro"]])}</section>
  <section class="card"><h2>Durante o treino</h2>${toggle("pf-autoRest", "Descanso automático", "Começa ao concluir cada série", p.autoRest)}${toggle("pf-sound", "Som no fim do descanso", "", p.sound)}${toggle("pf-vibrate", "Vibração", "Leve na série, dupla no recorde, forte no descanso", p.vibrate)}${P.map(q => toggle("pf-push", `Sugerir subir carga: ${who(q)}`, q === "ela" && !pushOn("ela") ? "Desligado por causa do plano de gestação" : "", pushOn(q)).replace('data-a="pf-push"', `data-a="pf-push" data-v="${q}"`)).join("")}</section>
  <section class="card"><h2>Galaxy Watch</h2><p class="md sec">${w || (native() ? "Nenhum treino recebido do relógio ainda." : "O relógio conversa com o app instalado no celular.")}</p><button class="btn alt" data-a="watch-push">${icon("watch")}Enviar treinos ao relógio</button></section>
  <section class="card"><h2>Seus dados</h2><button class="btn alt" data-a="exp-json">Salvar cópia de segurança (JSON)</button><button class="btn alt" data-a="exp-csv">Exportar séries em planilha (CSV)</button><button class="btn ghost" data-a="restore">Restaurar de um arquivo</button>${m?.done ? `<p class="md sec">Migrado da 4.5 em ${ddmm(ymd(new Date(m.em)))}: ${m.v4.treinos.ela + m.v4.treinos.ele} treinos e ${m.v4.series.ela + m.v4.series.ele} séries conferidos. Os dados da 4.5 continuam guardados.</p>` : ""}</section>
  <button class="btn danger" data-a="signout">Sair da conta</button><p class="sm sec" style="text-align:center">Spotter 5.0 · Treino a dois</p>`;
}
const flip = (k: "autoRest" | "sound" | "vibrate") => () => { prefs.set({ [k]: !prefs.get()[k] }); refresh(); };
on({
  "leave-test": leaveTest, "code-share": () => shareText(`Entre no nosso casal no Spotter com o código ${couple}`), "sync-now": () => { if (!navigator.onLine) return toast("Sem internet agora. Os dados estão guardados no celular."); retry(); toast("Sincronizando…"); },
  theme: v => { prefs.set({ theme: v as any }); applyTheme(); refresh(); }, "pf-autoRest": flip("autoRest"), "pf-sound": flip("sound"), "pf-vibrate": flip("vibrate"),
  "pf-push": v => { const n = { ela: pushOn("ela"), ele: pushOn("ele") }; n[v as Person] = !n[v as Person]; prefs.set({ push: n }); refresh(); },
  "watch-push": () => { pushWatch(true); toast(native() ? "Treinos enviados ao relógio" : "Disponível no app instalado"); },
  "exp-json": async () => { try { toast((await exportJson()) ? "Cópia de segurança salva" : "Nada foi salvo"); } catch { toast("Não consegui montar a cópia. Confira a internet."); } }, "exp-csv": async () => { try { toast((await exportCsv()) ? "Planilha salva" : "Nada foi salvo"); } catch { toast("Não consegui montar a planilha. Confira a internet."); } },
  restore: async () => { try { const b = await pickBackup(); if (!b) return; if (b.casal !== couple) toast("Atenção: este arquivo é de outro código de casal."); const n = Object.keys(b.v5).filter(k => k.startsWith("s~")).length; confirm("Restaurar este arquivo?", `Cópia de ${ddmm(b.em.slice(0, 10))}, com ${n} treinos${b.casal !== couple ? " de OUTRO casal" : ""}. Registros iguais voltam ao que estava no arquivo; os criados depois continuam.`, "Restaurar", async () => { try { await restore(b.v5); toast("Dados restaurados"); } catch { toast("A restauração parou. Confira a internet e tente de novo."); } }); } catch (e: any) { toast(e.message); } },
  signout: () => confirm("Sair da conta?", status().n ? `Há ${status().n} alterações que ainda não subiram. Espere a nuvem ficar verde antes de sair.` : "Os treinos continuam na nuvem. É só entrar de novo.", "Sair", async () => { closeSync(); call("signOut"); try { await auth.signOut(); } catch { } location.reload(); })
});
export { S, go };
