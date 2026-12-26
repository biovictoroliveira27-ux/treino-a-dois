import { Person, who } from "../../domain/util";
export const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
/** Notas do plano podem ter negrito; o resto do HTML é neutralizado. */
export const rich = (s: string) => esc(s).replace(/&lt;(\/?)b&gt;/g, "<$1b>");
export const $ = (id: string) => document.getElementById(id) as any;
export const val = (id: string): string => $(id)?.value ?? "";

/* ---------- Ações: <button data-a="nome" data-v="valor"> ---------- */
type Fn = (v: string, el: HTMLElement) => any;
const acts: Record<string, Fn> = {};
export const on = (m: Record<string, Fn>) => { Object.assign(acts, m); };
export const run = (a: string, v = "", el: any = document.body) => { const f = acts[a]; if (f) { const bad = (e: any) => { console.error("ação", a, e); toast("Algo deu errado nesse botão. Tente de novo; se repetir, feche e abra o app."); }; try { const r = f(v, el); if (r?.catch) r.catch(bad); return r; } catch (e) { bad(e); return; } } console.warn("sem ação", a); };
document.addEventListener("click", e => { const t = (e.target as HTMLElement).closest<HTMLElement>("[data-a]"); if (t && !(t as any).disabled) run(t.dataset.a!, t.dataset.v || "", t); });
document.addEventListener("change", e => { const t = e.target as HTMLElement; if (t.dataset?.c) run(t.dataset.c, (t as any).value, t); });
document.addEventListener("input", e => { const t = e.target as HTMLElement; if (t.dataset?.i) run(t.dataset.i, (t as any).value, t); });

const I: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', star: '<path d="M12 4l2.500 5.200 5.700.7-4.200 3.900 1.100 5.600L12 16.600l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z"/>',
  hoje: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', treinos: '<path d="M3 12h18M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5"/>', prog: '<path d="M4 4v16h16M7 15l4-5 3 3 5-7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M6 9l6 6 6-6"/>', next: '<path d="M9 5l7 7-7 7"/>', prev: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8 9h8M8 13h4"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.6v.2"/>', swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', copy: '<path d="M8 8h11v12H8zM5 16V4h11"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', play: '<path d="M8 5l11 7-11 7z"/>', heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.400-7 10-7 10z"/>', watch: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l.6-4h4.800L15 7M9 17l.6 4h4.800l.6-4"/>'
};
export const icon = (n: string, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;
export const trophy = (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10v2h4v3a5 5 0 0 1-4.600 5A5.500 5.500 0 0 1 13 16.900V19h3v2H8v-2h3v-2.100A5.500 5.500 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4zm0 4H5v1a3 3 0 0 0 2 2.800zm10 0v3.800A3 3 0 0 0 19 8V7z"/></svg>`;
/** A marca: a barra enverga com o peso e vira um S, com a anilha de cada um numa ponta. As cores da barra mudam com o fundo. */
export const markSvg = (h: number, bar: string, shade: string, grip: string) => `<svg xmlns="http://www.w3.org/2000/svg" class="mark" height="${h}" width="${h}" viewBox="-206 -206 412 412" aria-hidden="true"><g transform="rotate(-10) scale(1.0) translate(0 -16)"><path d="M118 -112H-34A64 64 0 0 0 -34 16H34A64 64 0 0 1 34 144H-118" fill="none" stroke="@S" stroke-width="54"/><path d="M118 -118H-34A70 70 0 0 0 -34 22" fill="none"/><path d="M118 -112H-34A64 64 0 0 0 -34 16H34A64 64 0 0 1 34 144H-118" transform="translate(-4 -7)" fill="none" stroke="@B" stroke-width="40"/><path d="M-33 30L-19 2" stroke="@R" stroke-width="6" stroke-linecap="round"/><path d="M-16 30L-2 2" stroke="@R" stroke-width="6" stroke-linecap="round"/><path d="M1 30L15 2" stroke="@R" stroke-width="6" stroke-linecap="round"/><path d="M18 30L32 2" stroke="@R" stroke-width="6" stroke-linecap="round"/><g transform="translate(86 -112)"><rect x="-2" y="-88.0" width="40" height="176" rx="13" fill="#0C7F71"/><rect x="-2" y="-88.0" width="31" height="168" rx="11" fill="#1FB39F"/><rect x="4" y="-76.0" width="7" height="130" rx="3.5" fill="#4FE0CB"/><rect x="46" y="-68.0" width="34" height="136" rx="13" fill="#0C7F71"/><rect x="46" y="-68.0" width="25" height="128" rx="11" fill="#1FB39F"/><rect x="52" y="-56.0" width="7" height="90" rx="3.5" fill="#4FE0CB"/><rect x="88" y="-47.0" width="26" height="94" rx="13" fill="#0C7F71"/><rect x="88" y="-47.0" width="17" height="86" rx="11" fill="#1FB39F"/><rect x="94" y="-35.0" width="7" height="48" rx="3.5" fill="#4FE0CB"/><rect x="114" y="-15" width="20" height="30" rx="8" fill="@B"/></g><g transform="translate(-86 144)"><rect x="-38" y="-88.0" width="40" height="176" rx="13" fill="#CF4E0C"/><rect x="-38" y="-88.0" width="31" height="168" rx="11" fill="#FF7A2F"/><rect x="-32" y="-76.0" width="7" height="130" rx="3.5" fill="#FFB27A"/><rect x="-80" y="-68.0" width="34" height="136" rx="13" fill="#CF4E0C"/><rect x="-80" y="-68.0" width="25" height="128" rx="11" fill="#FF7A2F"/><rect x="-74" y="-56.0" width="7" height="90" rx="3.5" fill="#FFB27A"/><rect x="-114" y="-47.0" width="26" height="94" rx="13" fill="#CF4E0C"/><rect x="-114" y="-47.0" width="17" height="86" rx="11" fill="#FF7A2F"/><rect x="-108" y="-35.0" width="7" height="48" rx="3.5" fill="#FFB27A"/><rect x="-134" y="-15" width="20" height="30" rx="8" fill="@B"/></g></g></svg>`.replace(/@B/g, bar).replace(/@S/g, shade).replace(/@R/g, grip);
export const mark = (h = 28) => markSvg(h, "var(--mk)", "var(--mk-s)", "var(--mk-g)");
export const logo = (s = 32) => mark(s);

export const tag = (p: Person, solid = false) => `<span class="tag ${p}${solid ? " solid" : ""}">${who(p)}</span>`;
export const whoTag = (w: any) => w?.ela && w?.ele ? `${tag("ela")}${tag("ele")}` : w?.ela ? tag("ela") : w?.ele ? tag("ele") : "";
export const seg = (a: string, cur: string, opts: [string, string][]) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</div>`;
export const tabs = (a: string, cur: string, opts: [string, string][]) => `<nav class="tabs">${opts.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</nav>`;
export const chip = (a: string, v: string, t: string, onn: boolean, cls = "") => `<button class="chip ${cls}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${onn}">${t}</button>`;
export const toggle = (a: string, t: string, sub: string, onn: boolean) => `<button class="toggle" role="switch" data-a="${a}" aria-checked="${onn}"><span class="g col"><span>${t}</span>${sub ? `<span class="md sec">${sub}</span>` : ""}</span><span class="switch"><i></i></span></button>`;
export const empty = (t: string, btn = "") => `<div class="empty"><p>${t}</p>${btn}</div>`;
export const skeleton = () => `<div class="skel" role="status" aria-label="Carregando"></div><div class="skel"></div><div class="skel"></div>`;

/* ---------- Painéis inferiores, em pilha ---------- */
interface Sh { r: () => string; keep?: boolean; key: string }
const stack: Sh[] = [];
const root = () => $("sheets");
function draw(i: number, anim = false) { const s = stack[i], el = root().children[i] as HTMLElement; if (!s || !el) return; const c = el.firstElementChild as HTMLElement, y = c?.scrollTop || 0; el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"${anim ? "" : ' style="animation:none"'}>${s.r()}</div>`; (el.firstElementChild as HTMLElement).scrollTop = y; }
export function sheet(r: () => string, o: { keep?: boolean; key?: string } = {}) { stack.push({ r, keep: o.keep, key: o.key || "" }); root().insertAdjacentHTML("beforeend", "<div></div>"); draw(stack.length - 1, true); }
export function closeSheet() { stack.pop(); root().lastElementChild?.remove(); }
export function closeAll() { while (stack.length) closeSheet(); }
export const redraw = () => draw(stack.length - 1);
export const sheetOpen = () => stack.length > 0;
/** Redesenha painéis só de leitura quando os dados mudam. */
export function redrawKey(key: string) { stack.forEach((s, i) => { if (s.key === key) draw(i); }); }
on({ close: () => closeSheet() });
document.addEventListener("click", e => { const t = e.target as HTMLElement; if (t.parentElement?.id === "sheets" && stack.length && !stack[stack.length - 1].keep) closeSheet(); });
export const head = (t: string, sub = "") => `<div class="row"><div class="g col"><h1 style="font-size:26px">${t}</h1>${sub ? `<span class="md sec">${sub}</span>` : ""}</div><button class="ico" data-a="close" aria-label="Fechar">${icon("x")}</button></div>`;
export function confirm(t: string, sub: string, yes: string, fn: () => void, danger = true) {
  sheet(() => `${head(t)}<p class="sec">${sub}</p><button class="btn ${danger ? "" : ""}" ${danger ? 'style="background:var(--danger);color:var(--bg-surface)"' : ""} data-a="confirm-yes">${yes}</button><button class="btn alt" data-a="close">Cancelar</button>`, { key: "confirm" });
  on({ "confirm-yes": () => { closeSheet(); fn(); } });
}
let tt: any;
export function toast(t: string, cls = "") { const el = $("toast"); el.className = "toast " + cls; el.textContent = t; el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, 3800); }
