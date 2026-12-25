import "./design-system/tokens.css";
import "./design-system/base.css";
import { app, setRender, render, go, applyTheme, role, Tab } from "./app";
import { init, auth, fb } from "./data/firebaseClient";
import { S, onChange, status, testMode, retry } from "./data/syncEngine";
import { libRepo, sessionsRepo } from "./data/repositories";
import { $, esc, icon, logo, on, skeleton, sheetOpen, closeSheet, redrawKey } from "./design-system/components/ui";
import * as Gate from "./screens/OnboardingScreen";
import * as Today from "./screens/TodayScreen";
import * as Cal from "./screens/CalendarScreen";
import * as Plans from "./screens/PlansScreen";
import * as Prog from "./screens/ProgressScreen";
import * as Prof from "./screens/ProfileScreen";
import * as Wo from "./screens/ActiveWorkoutScreen";
import { drainWatch, pushWatch } from "./native/watchBridge";

const SCREENS: Record<Tab, () => string> = { hoje: Today.render, cal: Cal.render, planos: Plans.render, prog: Prog.render, perfil: Prof.render };
let pendingDraw = false;
const typing = () => { const a = document.activeElement as HTMLElement; return !!a && /INPUT|TEXTAREA/.test(a.tagName) && !!a.closest("#app") && !(a as any).readOnly; };
function draw() {
  const root = $("app");
  if (app.gate !== "app") { const c = val_(); root.innerHTML = Gate.render_(); if (c && $("g-code")) $("g-code").value = c; return; }
  const st = status(), short: any = { synced: "Salvo", syncing: "Enviando", loading: "Abrindo", offline: st.n ? `Offline · ${st.n}` : "Offline", error: "Erro" };
  let body: string; try { body = !S.ready ? (st.s === "error" ? `<div class="banner err">${esc(st.text)}</div><button class="btn alt" data-a="retry">Tentar de novo</button>` : skeleton()) : SCREENS[app.tab](); } catch (e: any) { console.error(e); body = `<div class="card"><h2>Esta tela não abriu</h2><p class="md sec">${esc(e.message)}. Seus dados estão salvos.</p><button class="btn alt" data-a="reload">Abrir o app de novo</button></div>`; }
  const wo = S.ready ? Wo.renderWorkout() : "", sc = $("wo-body")?.scrollTop || 0;
  root.innerHTML = `<header class="top"><div class="brand">${logo(36)}<span>Spotter</span>${testMode() ? '<span class="tag gold">Teste</span>' : ""}</div><button class="badge-sync" data-a="tab" data-v="perfil" aria-label="${esc(st.text)}"><i class="dot ${st.s}"></i>${short[st.s]}</button><button class="avatar ${role()}" data-a="tab" data-v="perfil" aria-label="Perfil e configurações">${esc((app.me?.displayName || "?")[0].toUpperCase())}</button></header>
    <main>${st.s === "error" && S.ready ? `<div class="banner err"><span class="g">${esc(st.text)}</span><button class="btn s alt" data-a="retry">Tentar</button></div>` : ""}${body}</main>${S.ready ? Wo.miniBar() : ""}
    <nav class="nav" aria-label="Principal"><div>${([["hoje", "Hoje"], ["cal", "Calendário"], ["planos", "Planos"], ["prog", "Progresso"]] as const).map(([k, t]) => `<button data-a="tab" data-v="${k}" ${app.tab === k ? 'aria-current="page"' : ""}>${icon(k)}${t}</button>`).join("")}</div></nav>${wo}`;
  document.body.style.overflow = wo ? "hidden" : ""; if (sc && $("wo-body")) $("wo-body").scrollTop = sc;
}
const val_ = () => $("g-code")?.value || "";
setRender(draw);
/* Mudança vinda da nuvem: espera a pessoa terminar de digitar antes de redesenhar */
onChange(() => {
  libRepo.sync(); if (app.gate !== "app") return;
  if (S.ready && S.readyS) { sessionsRepo.closeStale(Wo.activeId()); drainWatch(); Gate.afterReady(); Wo.liveCheck(); pushWatch(); }
  if (typing()) { pendingDraw = true; return; } draw(); redrawKey("day");
});
document.addEventListener("focusout", () => setTimeout(() => { if (pendingDraw && !typing()) { pendingDraw = false; draw(); } }, 120));
on({ tab: v => go(v as Tab), retry: () => retry(), reload: () => location.reload() });

Object.assign(window, {
  onBack: () => { if (sheetOpen()) { closeSheet(); return true; } if (app.gate === "app" && Wo.backWorkout()) return true; if (app.gate === "app" && app.tab !== "hoje") { go("hoje"); return true; } return false; },
  onNativeSignIn: async (t: string) => { try { await auth.signInWithCredential(fb().auth.GoogleAuthProvider.credential(t)); } catch (e: any) { app.gate = "login"; app.gateMsg = `Não foi possível entrar (${e.code || e.message}).`; render(); } },
  onNativeSignInError: (m: string) => { app.gate = "login"; app.gateMsg = m === "cancelado" ? "" : "Não foi possível entrar com o Google. " + m; render(); },
  onAppResume: () => { if (app.gate === "app") { drainWatch(); render(); } }
});
applyTheme(); matchMedia("(prefers-color-scheme: dark)").addListener(applyTheme); draw();
if (init()) auth.onAuthStateChanged(Gate.onUser); else { app.gateMsg = "O app não carregou por completo. Feche e abra de novo."; app.gate = "login"; draw(); }
