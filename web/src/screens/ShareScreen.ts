import { esc, icon, on, sheet, head, seg, toggle, toast, redraw } from "../design-system/components/ui";
import { markSvg } from "../design-system/components/ui";
import { bodyMap } from "../design-system/components/muscle";
import { sessionsRepo } from "../data/repositories";
import { countSets } from "../domain/session";
import { ShareData, shareData } from "../domain/share";
import { Person, P, MESES } from "../domain/util";
import { shareTo, saveImage, pickImage } from "../native/bridge";

/* A imagem é desenhada no próprio celular; a foto escolhida não sai dele até vocês postarem. */
let make: (w: Person[], kg: boolean) => ShareData, opts: Person[] = [], who = "both", kg = true, hasKg = true, format = "story", photo: HTMLImageElement | null = null, bg = "cor", url = "", job = 0, exs = true;
const W = 1080, H = () => (format === "story" ? 1920 : 1350);
const C = { ink: "#10201C", ela: "#0A665E", ele: "#A84408", white: "#FFFFFF" };
type G = CanvasRenderingContext2D;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Texto que encolhe até caber na largura. */
function T(g: G, t: string, x: number, y: number, s: number, o: { w?: string; st?: string; col?: string; al?: CanvasTextAlign; max?: number } = {}) { const { w = "700", st = "expanded", col = C.white, al = "left", max = W - 2 * x } = o; g.fillStyle = col; g.textAlign = al; for (; ; s -= 2) { g.font = `${w} ${st} ${s}px Archivo`; if (s < 24 || g.measureText(t).width <= max) break; } g.fillText(t, x, y); return g.measureText(t).width; }
const svgImg = (svg: string) => load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
/** Frente e costas, com os músculos do dia acesos. */
async function body(g: G, d: ShareData, x1: number, y: number, h: number, base: string, bo: number, on: string) { if (!Object.keys(d.load).length) return; const w = h * .42, gap = h * .06; for (const [i, side] of (["front", "back"] as const).entries()) { const svg = bodyMap(side, { load: d.load, color: on, h: Math.round(h) }).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" fill="${base}" fill-opacity="${bo}"`).replace(/fill-opacity:([\d.]+)/g, (_, o) => `fill-opacity:${Math.max(.72, +o)}`); g.drawImage(await svgImg(svg), x1 - (2 - i) * w - (1 - i) * gap, y, w, h); } }
/** Quebra em até duas linhas, no espaço que deixa as linhas mais parecidas. */
function lines(g: G, t: string, s: number, max: number): string[] { g.font = `800 expanded ${s}px Archivo`; if (g.measureText(t).width <= max || !t.includes(" ")) return [t]; const w = t.split(" "); let best = [t], m = 1e9; for (let i = 1; i < w.length; i++) { if (w[i - 1] === "e") continue; const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), x = Math.max(g.measureText(a).width, g.measureText(b).width); if (x < m) { m = x; best = [a, b]; } } return best; }
const PAPER = "#E9EDEB", GOLD = "#F2B632";
/** A pilha do dia: cada exercício é uma anilha na barra. Verde dela, laranja dele; ponto dourado marca recorde. */
function stack(g: G, d: ShareData, y0: number, y1: number, o: { cx: number; w: number; bar: string; hi: number; top?: boolean }) {
  const max = 9, l = d.slabs.length > max ? [...d.slabs.slice(0, max - 1), { n: `Mais ${d.slabs.length - max + 1} exercícios`, w: 1, who: d.who } as ShareData["slabs"][0]] : d.slabs; if (!l.length) return y1;
  const cap = o.hi > 80 ? 40 : 20, gap = o.hi > 80 ? 10 : 7, sh = Math.min(o.hi, (y1 - y0 - 2 * cap - gap * (l.length - 1)) / l.length), tot = sh * l.length + gap * (l.length - 1), y = o.top ? y1 - cap - tot : y0 + (y1 - y0 - tot) / 2, m = Math.max(...l.map(x => x.w)), bw = o.hi > 80 ? 30 : 18, r = Math.min(sh * .26, 24), f = Math.min(48, sh * .54);
  g.fillStyle = o.bar; g.beginPath(); g.roundRect(o.cx - bw / 2, y - cap, bw, tot + 2 * cap, bw / 3); g.fill();
  l.forEach((x, i) => { const yy = y + i * (sh + gap), hw = (o.w / 2) * (.62 + .38 * (x.w / m) ** 1.4), a = x.who.includes("ela") || !x.who.length, b = x.who.includes("ele") || !x.who.length;
    g.save(); g.beginPath(); g.roundRect(o.cx - hw, yy, 2 * hw, sh, r); g.clip(); g.fillStyle = a ? C.ela : C.ele; g.fillRect(o.cx - hw, yy, hw + 1, sh); g.fillStyle = b ? C.ele : C.ela; g.fillRect(o.cx, yy, hw, sh); g.restore();
    T(g, x.n.replace(/\s*\(.*\)$/, ""), o.cx, yy + sh / 2 + f * .35, f, { al: "center", w: "700", st: "semi-expanded", max: 2 * hw - (x.pr ? sh * 1.7 : 40) });
    if (x.pr) { g.fillStyle = GOLD; g.beginPath(); g.arc(o.cx + hw - sh * .5, yy + sh / 2, Math.min(15, sh * .17), 0, 7); g.fill(); } });
  return y - cap;
}
export async function draw(d: ShareData, story: boolean, pic: HTMLImageElement | null): Promise<string> {
  d = { ...d, title: d.title.replace(/Full body( \d)?/, m => m.replace(/ /g, "\u00a0")) }; // "Full body 1" não se quebra em duas linhas
  const h = story ? 1920 : 1350, c = document.createElement("canvas"); c.width = W; c.height = h; const g = c.getContext("2d")!;
  await Promise.all(["800 60px Archivo", "900 200px Archivo", "500 40px Archivo"].map(f => document.fonts.load(f)));
  // As bordas do Story ficam atrás dos botões do Instagram: o texto mora entre topo e base seguros
  const X = 84, top = story ? 262 : 80, base = h - (story ? 330 : 80), ink = pic ? C.white : C.ink;
  g.fillStyle = PAPER; g.fillRect(0, 0, W, h);
  if (pic) { const k = Math.max(W / pic.width, h / pic.height), w = pic.width * k, ph = pic.height * k; g.drawImage(pic, (W - w) / 2, (h - ph) / 2, w, ph); const gr = g.createLinearGradient(0, h * .2, 0, h); gr.addColorStop(0, "rgba(16,32,28,0)"); gr.addColorStop(.38, "rgba(16,32,28,.62)"); gr.addColorStop(1, "rgba(16,32,28,.93)"); g.fillStyle = gr; g.fillRect(0, 0, W, h); }
  const when = d.date.length > 7 ? `${+d.date.slice(8)} de ${MESES[+d.date.slice(5, 7) - 1]}` : "", R = W - X, both = d.who.length > 1, n = d.stats.length;
  // Assinatura
  g.drawImage(await svgImg(pic ? markSvg(76, "#FFF3E3", "#D9C3A6", "#B79F80") : markSvg(76, "#24453D", "#14211D", "#D9C3A6")), X - 12, base - 52, 76, 76); T(g, "Spotter", X + 72, base, 38, { w: "800", col: ink }); if (when) T(g, when, R, base, 36, { w: "500", st: "normal", al: "right", col: ink, max: 420 });
  // Números de apoio, numa linha
  const y2 = base - (story ? 104 : 88); d.stats.forEach(([a, b], i) => { g.font = "800 normal 40px Archivo"; const wa = g.measureText(a).width; g.font = "500 normal 36px Archivo"; const wb = g.measureText(" " + b).width, rec = /^recorde/.test(b), full = wa + wb + (rec ? 34 : 0), x = i === 0 ? X : i === n - 1 ? R - full : (X + R - full) / 2; T(g, a, x, y2, 40, { w: "800", st: "normal", col: ink, max: 400 }); T(g, " " + b, x + wa, y2, 36, { w: "500", st: "normal", col: ink, max: 400 }); if (rec) { g.fillStyle = GOLD; g.beginPath(); g.arc(x + full - 11, y2 - 13, 11, 0, 7); g.fill(); } });
  // Volume: o número sempre com a unidade e a explicação do lado
  let foot = y2 - 62; if (d.vol) { const y = y2 - (story ? 84 : 74), s = story ? 190 : 164; g.font = `900 extra-condensed ${s}px Archivo`; const w = T(g, d.vol.toLocaleString("pt-BR"), X - 4, y, s, { w: "900", st: "extra-condensed", col: ink, max: 480 }), k = T(g, "kg", X + w + 14, y, s * .5, { w: "900", st: "extra-condensed", col: ink, max: 120 }), x = X + w + k + 46; T(g, "Volume total de carga", x, y - s * .36, 44, { w: "800", st: "semi-expanded", col: ink, max: R - x }); T(g, both ? "soma de todas as séries dos dois" : "soma de todas as séries do treino", x, y - s * .36 + 46, 32, { w: "500", st: "normal", col: ink, max: R - x }); foot = y - s * .74 - (story ? 40 : 32); }
  const lit = d.who.length === 1 && d.who[0] === "ela" ? (pic ? "#4FE0CB" : C.ela) : pic ? "#FF9A4D" : "#D9560F";
  if (pic) { // A foto fica livre em cima; embaixo, a pilha à esquerda e o corpo à direita
    const bh = story ? 330 : 270, tw = 2 * bh * .42 + bh * .06, sw = R - X - tw - 40, t = exs ? stack(g, d, foot - (story ? 560 : 430), foot, { cx: X + sw / 2, w: sw, bar: C.white, hi: story ? 58 : 48, top: true }) : foot - bh; await body(g, d, R, Math.max(t, foot - bh - 10), bh, "#FFFFFF", .34, lit);
    T(g, d.title, X - 4, Math.min(t, foot - bh) - 34, story ? 112 : 96, { w: "800", col: C.white, max: R - X }); return c.toDataURL("image/jpeg", .93);
  }
  const hb = story ? 300 : 236, bw = Object.keys(d.load).length ? 2 * hb * .42 + hb * .06 + 30 : 0; await body(g, d, R, top - 6, hb, C.ink, .15, lit);
  let s = story ? 150 : 118; const mw = W - 2 * X - bw; let l = lines(g, d.title, s, mw); for (; s > 60; s -= 4) { l = lines(g, d.title, s, mw); g.font = `800 expanded ${s}px Archivo`; if (l.every(t => g.measureText(t).width <= mw)) break; }
  l.forEach((t, i) => T(g, t, X - 6, top + s * .74 + i * s * .96, s, { w: "800", col: ink, max: mw + 20 }));
  stack(g, d, Math.max(top + s * .74 + (l.length - 1) * s * .96 + 36, bw ? top + hb + 4 : 0), foot, { cx: W / 2, w: W - 2 * 44, bar: C.ink, hi: 128 });
  return c.toDataURL("image/jpeg", .93);
}
async function paint() { const my = ++job, d = make(who === "both" ? opts : [who as Person], kg); try { const u = await draw(d, format === "story", bg === "foto" ? photo : null); if (my !== job) return; url = u; const i = document.getElementById("sh-img") as HTMLImageElement | null; if (i) { i.src = u; i.hidden = false; } } catch (e) { console.warn("imagem", e); toast("Não deu para montar a imagem. Tente de novo."); } }
function view() {
  return `${head("Compartilhar treino")}<div class="shot ${format}"><img id="sh-img" ${url ? `src="${url}"` : "hidden"} alt="Prévia da imagem"></div>
    ${seg("sh-fmt", format, [["story", "Story"], ["feed", "Feed"]])}
    <div class="row"><button class="btn s ${bg === "cor" ? "" : "alt"} g" data-a="sh-cor" aria-pressed="${bg === "cor"}">Pilha do dia</button><button class="btn s ${bg === "foto" ? "" : "alt"} g" data-a="sh-pic" aria-pressed="${bg === "foto"}">${bg === "foto" ? "Trocar a foto" : "Usar uma foto"}</button></div>
    ${opts.length > 1 ? seg("sh-who", who, [["both", "Nós dois"], ["ela", "Só ela"], ["ele", "Só ele"]]) : ""}${hasKg ? toggle("sh-kg", "Mostrar o volume total de carga", "", kg) : ""}${bg === "foto" ? toggle("sh-ex", "Mostrar os exercícios sobre a foto", "", exs) : ""}
    <button class="btn" data-a="sh-ig">Postar no Instagram</button><div class="row"><button class="btn alt g" data-a="sh-save">Salvar imagem</button><button class="btn alt g" data-a="sh-any">Outro app</button></div>`;
}
function open(m: typeof make, o: Person[], k: boolean) { make = m; opts = o; who = o.length > 1 ? "both" : o[0]; hasKg = k; kg = k; format = "story"; bg = "cor"; photo = null; url = ""; sheet(view, { key: "share" }); paint(); }
export async function openShare(id: string) { const s = sessionsRepo.get(id) || await sessionsRepo.load(id); if (!s) return toast("Os detalhes deste treino não estão neste celular."); const o = P.filter(p => countSets(s, p)); if (!o.length) return toast("Este treino não tem séries registradas para mostrar."); open((w, k) => shareData(s, w, k), o, o.some(p => shareData(s, [p], true).vol > 0)); }
export const openMonth = (d: ShareData) => open(() => d, ["ela"], false);
const upd = () => { redraw(); paint(); };
const ready = async () => { if (!url) await paint(); return url; };
const send = async (t: "instagram" | "any") => { const u = await ready(); if (!u) return; const r = await shareTo(u, t); if (r === "sem-app") toast("O Instagram não está instalado neste celular. Use “Outro app” ou salve a imagem."); else if (r === "erro") toast("Não deu para abrir. Salve a imagem e poste por lá."); };
on({
  "sh-open": v => openShare(v), "sh-fmt": v => { format = v; upd(); }, "sh-who": v => { who = v; upd(); }, "sh-kg": () => { kg = !kg; upd(); }, "sh-ex": () => { exs = !exs; upd(); }, "sh-cor": () => { bg = "cor"; upd(); },
  "sh-pic": async () => { const u = await pickImage(); if (!u) return; try { photo = await load(u); bg = "foto"; upd(); } catch { toast("Não consegui abrir essa foto. Tente outra."); } },
  "sh-ig": () => send("instagram"), "sh-any": () => send("any"), "sh-save": async () => { const u = await ready(); if (u) toast(await saveImage(u) ? "Imagem salva na galeria" : "Não deu para salvar a imagem."); }
});
export { esc, icon };
