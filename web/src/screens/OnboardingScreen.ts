import { app, render, role } from "../app";
import { auth, db, fb } from "../data/firebaseClient";
import { call, native } from "../native/bridge";
import { ls } from "../data/localStore";
import { esc, on, val, logo, icon } from "../design-system/components/ui";
import { open, S, status } from "../data/syncEngine";
import { metaRepo } from "../data/repositories";
import { migrate, importNew, Result } from "../data/migrate";
import { exportJson } from "../data/backup";
import { P, who, fmt } from "../domain/util";

const gate = (g: string, msg = "") => { app.gate = g; app.gateMsg = msg; render(); };
let mig: { step: string; res: Result | null; test: boolean; err: string; saved: boolean } = { step: "", res: null, test: false, err: "", saved: false };
const modeKey = () => `v5-modo-${app.profile?.couple}`;

export async function saveProfile(patch: any) {
  app.profile = { ...(app.profile || {}), ...patch, name: app.me.displayName || "", email: app.me.email || "", updatedAt: Date.now() };
  ls.put("profile-" + app.me.uid, app.profile); await db.collection("users").doc(app.me.uid).set(app.profile, { merge: true });
}
export async function onUser(u: any) {
  app.me = u; if (!u) return gate("login", app.gateMsg);
  app.profile = ls.json("profile-" + u.uid, null);
  if (app.profile?.couple && app.profile?.role) next();
  try { const s = await db.collection("users").doc(u.uid).get(); if (s.exists) { const had = app.profile?.couple; app.profile = s.data(); ls.put("profile-" + u.uid, app.profile); if (had && had === app.profile.couple) return; } } catch { if (app.profile?.couple) return; }
  next();
}
export function next() {
  if (!app.profile?.role) return gate("role"); if (!app.profile?.couple) return gate("couple");
  const m = ls.get(modeKey()); if (m === "test" || m === "real") { open(app.profile.couple, m === "test"); gate("app"); return; }
  gate("mig"); peer = false;
  db.collection("couples").doc(app.profile.couple).collection("sessions").doc("v5~a~meta~mig").get().then((d: any) => { if (d.exists && d.data().done) { peer = true; render(); } }).catch(() => { });
}
let peer = false;
/** Aberto com a migração já feita: busca o que o outro celular registrou na 4.5. */
let checked = ""; export function afterReady() { const k = app.profile?.couple + (ls.get(modeKey()) || ""); if (checked === k || !S.ready || !navigator.onLine) return; checked = k; const m = metaRepo.mig(); if (!m?.done && status().s === "synced") { gate("mig"); return; } importNew().catch(() => { checked = ""; }); }

on({
  login: () => { gate("busy", "Abrindo o login do Google…"); if (native()) call("signIn"); else auth.signInWithPopup(new (fb().auth.GoogleAuthProvider)()).catch((e: any) => gate("login", `Não foi possível entrar (${e.code || e.message}).`)); },
  role: async v => { gate("busy", "Salvando…"); try { await saveProfile({ role: v }); next(); } catch { gate("role", "Não foi possível salvar. Confira a internet e tente de novo."); } },
  "couple-new": async () => {
    gate("busy", "Criando o casal…"); const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join("");
    try { await db.collection("couples").doc(code).set({ members: [app.me.uid], createdBy: app.me.uid, createdAt: Date.now() }); await saveProfile({ couple: code }); ls.set(modeKey(), "real"); open(code, false); await migrate(() => { }); next(); } catch (e: any) { gate("couple", `Não foi possível criar o casal (${e.code || "erro"}). Confira a internet.`); }
  },
  "couple-join": async () => {
    const code = val("g-code").trim().toUpperCase(); if (code.length !== 6) return gate("couple", "O código tem 6 letras ou números.");
    gate("busy", "Entrando no casal…"); const ref = db.collection("couples").doc(code);
    try { let member = false; try { const s = await ref.get(); member = s.exists && (s.data().members || []).includes(app.me.uid); } catch { } if (!member) await ref.update({ members: fb().firestore.FieldValue.arrayUnion(app.me.uid) }); await saveProfile({ couple: code }); next(); }
    catch (e: any) { gate("couple", e?.code === "not-found" ? "Código não encontrado. Confira as letras e números." : e?.code === "permission-denied" ? "Esse casal já tem duas pessoas, ou o código está errado." : `Não foi possível entrar (${e?.code || "erro"}). Confira a internet.`); }
  },
  "mig-backup": async () => { try { open(app.profile.couple, false); mig.saved = await exportJson(); mig.err = mig.saved ? "" : "A cópia não foi salva. Tente de novo e escolha uma pasta."; } catch { mig.err = "Não consegui ler os dados. Confira a internet e tente de novo."; } render(); },
  "mig-go": async v => {
    if (!navigator.onLine) { mig.err = "Conecte à internet para copiar os dados."; return render(); }
    mig = { ...mig, test: v === "test", step: "Preparando…", err: "", res: null }; gate("migrating");
    try {
      open(app.profile.couple, mig.test);
      // O outro celular já migrou? Então é só entrar.
      if (!mig.test) { await new Promise<void>(r => { const t0 = Date.now(), i = setInterval(() => { if ((S.ready && status().s === "synced") || Date.now() - t0 > 12000) { clearInterval(i); r(); } }, 150); }); if (metaRepo.mig()?.done) { ls.set(modeKey(), "real"); return next(); } }
      mig.res = await migrate(t => { mig.step = t; render(); }); gate("migdone");
    } catch (e: any) { mig.err = `A cópia parou (${e?.code || e?.message || "erro"}). Nada da versão 4.5 foi alterado. Confira a internet e tente de novo.`; gate("mig"); }
  },
  "mig-open": () => { ls.set(modeKey(), mig.test ? "test" : "real"); app.tab = "hoje"; next(); },
  "mig-back": () => gate("mig")
});
export function leaveTest() { ls.del(modeKey()); checked = ""; mig = { step: "", res: null, test: false, err: "", saved: false }; gate("mig"); }

const wrap = (t: string, sub: string, body: string) => `<div class="gate">${logo(84)}<div class="col"><h1 class="xl">${t}</h1><p class="sec">${sub}</p></div>${body}${app.gateMsg || mig.err ? `<p class="banner err" role="alert">${esc(app.gateMsg || mig.err)}</p>` : ""}</div>`;
export function render_(): string {
  const n = app.me?.displayName?.split(" ")[0];
  switch (app.gate) {
    case "login": return wrap("Spotter", "Treino a dois. Entre com a sua conta Google: os treinos ficam salvos na nuvem.", `<button class="btn" data-a="login">Entrar com Google</button>`);
    case "role": return wrap(`Olá${n ? ", " + esc(n) : ""}!`, "Qual treino é o seu? Dá para registrar o do outro também.", `<div class="row"><button class="btn p ela" data-a="role" data-v="ela">Ela</button><button class="btn p ele" data-a="role" data-v="ele">Ele</button></div>`);
    case "couple": return wrap("Vocês dois", "Um cria o casal e o outro entra com o código.", `<button class="btn" data-a="couple-new">Criar nosso casal</button><div class="line"></div><label class="fld">Código que o seu par enviou<input class="in" id="g-code" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Ex.: K7QF2M"></label><button class="btn alt" data-a="couple-join">Entrar no casal</button>`);
    case "mig": return wrap("Spotter 5.0", "Falta trazer seus treinos. A 5.0 trabalha numa cópia: os dados da 4.5 não são alterados nem apagados.", `
      <div class="card"><span class="tag">Para conhecer</span><h2>Modo de teste</h2><p class="md sec">Copia tudo para uma área separada. Mexa à vontade: nada vai para o seu histórico de verdade.</p><button class="btn" data-a="mig-go" data-v="test">Analisar em modo de teste</button></div>
      <div class="card"><span class="tag">Para valer</span><h2>Usar com os dados reais</h2>${peer ? `<p class="md sec">Os dados do casal já foram migrados e conferidos.</p><button class="btn alt" data-a="mig-go" data-v="real">Entrar e usar</button>` : `<p class="md sec">1. Guarde uma cópia de segurança em arquivo.<br>2. Migre. O app confere treinos, séries, recordes e pesos.</p><button class="btn alt" data-a="mig-backup">${mig.saved ? icon("check") + "Cópia salva" : "Salvar cópia de segurança"}</button><button class="btn alt" data-a="mig-go" data-v="real" ${mig.saved ? "" : "disabled"}>Migrar e começar a usar</button>`}</div>`);
    case "migrating": return wrap("Copiando", esc(mig.step), `<div class="bar"><i style="width:60%" class="dot syncing"></i></div><p class="md sec">Não feche o app.</p>`);
    case "migdone": { const { v4, v5, ok } = mig.res!; const row = (t: string, a: any, b: any) => `<tr><td>${t}</td><td>${fmt(a)}</td><td>${fmt(b)}</td><td class="${a === b ? "ok-t" : "bad"}">${a === b ? "✓" : "≠"}</td></tr>`;
      return wrap(ok ? "Tudo conferido" : "Os totais não batem", ok ? "Cada número abaixo foi lido de volta da nuvem." : "A migração não foi concluída. A 4.5 continua intacta: tente de novo e, se repetir, guarde uma foto desta tela.", `<div class="card"><table class="tbl"><thead><tr><th></th><th>4.5</th><th>Agora</th><th></th></tr></thead><tbody>${P.map(p => row(`Treinos ${who(p)}`, v4.treinos[p], v5.treinos[p]) + row(`Séries ${who(p)}`, v4.series[p], v5.series[p]) + row(`Repetições ${who(p)}`, v4.reps[p], v5.reps[p]) + row(`Recordes ${who(p)}`, v4.recordes[p], v5.recordes[p]) + row(`Pesagens ${who(p)}`, v4.pesagens[p], v5.pesagens[p])).join("")}${row("Anotações", v4.notas, v5.notas)}</tbody></table></div>${ok ? `<button class="btn" data-a="mig-open">${mig.test ? "Abrir em modo de teste" : "Abrir o Spotter"}</button>` : `<button class="btn" data-a="mig-back">Voltar</button>`}`); }
    default: return wrap("Spotter", esc(app.gateMsg || "Abrindo…"), "").replace(/<p class="banner err"[\s\S]*?<\/p>/, "");
  }
}
export { role };
