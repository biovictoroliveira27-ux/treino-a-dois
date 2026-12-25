import type { Person } from "./domain/util";
import { ls, prefs } from "./data/localStore";
import { plansRepo } from "./data/repositories";
/** Estado de navegação e de conta, compartilhado pelas telas. */
export type Tab = "hoje" | "cal" | "treinos" | "prog" | "perfil";
export const app = { tab: "hoje" as Tab, me: null as any, profile: null as any, gate: "boot" as string, gateMsg: "" };
export const role = (): Person => (app.profile?.role === "ela" ? "ela" : "ele");
let r = () => { }; export const setRender = (f: () => void) => { r = f; }; export const render = () => r();
export function go(t: Tab) { app.tab = t; r(); scrollTo(0, 0); }
export function applyTheme() { const t = prefs.get().theme, dark = t === "escuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.toggleAttribute("data-dark", dark); try { (window as any).AndroidApp?.setBars?.(dark); } catch { } }
/** Sugerir subir carga? No plano de gestação, começa desligado para ela: não é fase de buscar recordes. */
export const pushOn = (p: Person) => { const x = prefs.get().push; return x ? x[p] : !(p === "ela" && plansRepo.active().gest); };
/** Fase da gestação que filtra as sugestões para ela; 0 = sem filtro. */
export const careful = (p: Person) => { const a = plansRepo.active(); return p === "ela" && a.gest ? a.phase || 1 : 0; };
export { ls };
