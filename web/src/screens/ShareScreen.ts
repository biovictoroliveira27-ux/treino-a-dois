import { esc, icon, on, sheet, head, seg, toggle, toast, redraw } from "../design-system/components/ui";
import { MARK } from "../design-system/components/ui";
import { bodyMap } from "../design-system/components/muscle";
import { sessionsRepo } from "../data/repositories";
import { countSets } from "../domain/session";
import { ShareData, shareData } from "../domain/share";
import { Person, P, fmt, MESES } from "../domain/util";
import { shareTo, saveImage, pickImage } from "../native/bridge";

/* A imagem é desenhada no próprio celular; a foto escolhida não sai dele até vocês postarem. */
let make: (w: Person[], kg: boolean) => ShareData, opts: Person[] = [], who = "both", kg = true, hasKg = true, format = "story", photo: HTMLImageElement | null = null, bg = "cor", url = "", job = 0;
const W = 1080, H = () => (format === "story" ? 1920 : 1350);
const C = { ink: "#10201C", ela: "#0A665E", ele: "#A84408", elaD: "#07504A", eleD: "#873504", white: "#FFFFFF" };
type G = CanvasRenderingContext2D;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Texto que encolhe até caber na largura. */
function T(g: G, t: string, x: number, y: number, s: number, o: { w?: string; st?: string; col?: string; al?: CanvasTextAlign; max?: number } = {}) { const { w = "700", st = "expanded", col = C.white, al = "left", max = W - 2 * x } = o; g.fillStyle = col; g.textAlign = al; for (; ; s -= 2) { g.font = `${w} ${st} ${s}px Archivo`; if (s < 24 || g.measureText(t).width <= max) break; } g.fillText(t, x, y); return g.measureText(t).width; }
/** A marca na imagem: uma cor só (`b` vazio) ou as duas peças. h = diâmetro. */
function mark(g: G, x: number, y: number, h: number, a: string, b = "") { const k = h / (2 * MARK.r); g.save(); g.translate(x, y); g.scale(k, k); if (!b) { g.fillStyle = a; g.fill(new Path2D(MARK.one)); } else { g.fillStyle = b; g.fill(new Path2D(MARK.base)); g.fill(new Path2D(MARK.b)); g.fillStyle = a; g.fill(new Path2D(MARK.a)); } g.restore(); }
export async function draw(d: ShareData, story: boolean, pic: HTMLImageElement | null): Promise<string> {
  const h = story ? 1920 : 1350, c = document.createElement("canvas"); c.width = W; c.height = h; const g = c.getContext("2d")!, both = d.who.length !== 1, solo = d.who[0];
  await Promise.all(["700 60px Archivo", "900 200px Archivo", "500 40px Archivo"].map(f => document.fonts.load(f)));
  g.fillStyle = C.ink; g.fillRect(0, 0, W, h);
  if (pic) {
    const k = Math.max(W / pic.width, h / pic.height), w = pic.width * k, ph = pic.height * k; g.drawImage(pic, (W - w) / 2, (h - ph) / 2, w, ph);
    let gr = g.createLinearGradient(0, h * .24, 0, h); gr.addColorStop(0, "rgba(16,32,28,0)"); gr.addColorStop(.32, "rgba(16,32,28,.66)"); gr.addColorStop(.6, "rgba(16,32,28,.8)"); gr.addColorStop(1, "rgba(16,32,28,.94)"); g.fillStyle = gr; g.fillRect(0, 0, W, h);
    gr = g.createLinearGradient(0, 0, 0, h * .24); gr.addColorStop(0, "rgba(16,32,28,.7)"); gr.addColorStop(1, "rgba(16,32,28,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, h);
  } else { mark(g, W / 2, h / 2, h * (story ? 1.17 : 1.3), both ? C.ela : C[solo], both ? C.ele : solo === "ela" ? C.elaD : C.eleD); // Sem o furo aqui: ele cairia atrás do título
    const hr = (h * (story ? 1.17 : 1.3)) / 12 + 3; for (const [col, s0] of [[both ? C.ele : solo === "ela" ? C.elaD : C.eleD, 1], [both ? C.ela : C[solo], -1]] as const) { g.fillStyle = col; g.beginPath(); g.arc(W / 2, h / 2, hr, s0 * Math.PI / 2, s0 * Math.PI * 1.5); g.fill(); } }
  // As bordas do Story ficam atrás dos botões do Instagram: o texto mora entre topo e base seguros
  const X = 84, top = story ? 262 : 84, base = h - (story ? 330 : 84);
  mark(g, X + 40, top + 44, 80, C.white); T(g, "Spotter", X + 98, top + 61, 50, { w: "800" });
  if (d.date.length > 7) T(g, `${+d.date.slice(8)} de ${MESES[+d.date.slice(5, 7) - 1]}`, W - X, top + 60, 38, { w: "500", st: "normal", al: "right", max: 420 });
  const n = d.stats.length, at = (i: number) => (n === 2 && i ? W / 2 + 44 : X + (i * (W - 2 * X)) / n), cw = (W - 2 * X) / n;
  d.stats.forEach(([a, b], i) => { T(g, a, at(i), base - 48, 112, { w: "900", st: "extra-condensed", max: cw - 24 }); T(g, b, at(i), base, 36, { w: "500", st: "normal", max: cw - 24 }); });
  const y = base - 236; T(g, d.heroLabel, X, y, 50); const hs = story ? 400 : 320; T(g, fmt(d.hero), X - 6, y - 72, hs, { w: "900", st: "extra-condensed" });
  const ty = y - 72 - hs * .74 - 48; T(g, d.title, X, ty, story ? 100 : 84, { w: "800" }); if (both && d.who.length) T(g, "Treino a dois", X, ty - (story ? 108 : 92), 40, { w: "500", st: "normal" });
  if (!pic && Object.keys(d.load).length) { // Corpo com os músculos do dia
    const a = top + 130, z = ty - (both ? 175 : 110), bh = Math.min(z - a, story ? 500 : 330), bw = bh * .42; if (bh > 160) for (const [i, side] of (["front", "back"] as const).entries()) { const svg = bodyMap(side, { load: d.load, color: "#FFFFFF", h: Math.round(bh) }).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" fill="#FFFFFF" fill-opacity=".2"').replace(/fill:#FFFFFF;fill-opacity:([\d.]+)/g, (_, o) => `fill:#FFFFFF;fill-opacity:${Math.max(.62, +o)}`); const im = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)), gap = 36, x0 = W - X - bw * 2 - gap; g.drawImage(im, x0 + i * (bw + gap), a, bw, bh); }
  }
  return c.toDataURL("image/jpeg", .93);
}
async function paint() { const my = ++job, d = make(who === "both" ? opts : [who as Person], kg); try { const u = await draw(d, format === "story", bg === "foto" ? photo : null); if (my !== job) return; url = u; const i = document.getElementById("sh-img") as HTMLImageElement | null; if (i) { i.src = u; i.hidden = false; } } catch (e) { console.warn("imagem", e); toast("Não deu para montar a imagem. Tente de novo."); } }
function view() {
  return `${head("Compartilhar treino")}<div class="shot ${format}"><img id="sh-img" ${url ? `src="${url}"` : "hidden"} alt="Prévia da imagem"></div>
    ${seg("sh-fmt", format, [["story", "Story"], ["feed", "Feed"]])}
    <div class="row"><button class="btn s ${bg === "cor" ? "" : "alt"} g" data-a="sh-cor" aria-pressed="${bg === "cor"}">Cores do app</button><button class="btn s ${bg === "foto" ? "" : "alt"} g" data-a="sh-pic" aria-pressed="${bg === "foto"}">${bg === "foto" ? "Trocar a foto" : "Usar uma foto"}</button></div>
    ${opts.length > 1 ? seg("sh-who", who, [["both", "Nós dois"], ["ela", "Só ela"], ["ele", "Só ele"]]) : ""}${hasKg ? toggle("sh-kg", "Mostrar o total de quilos", "", kg) : ""}
    <button class="btn" data-a="sh-ig">Postar no Instagram</button><div class="row"><button class="btn alt g" data-a="sh-save">Salvar imagem</button><button class="btn alt g" data-a="sh-any">Outro app</button></div>`;
}
function open(m: typeof make, o: Person[], k: boolean) { make = m; opts = o; who = o.length > 1 ? "both" : o[0]; hasKg = k; kg = k; format = "story"; bg = "cor"; photo = null; url = ""; sheet(view, { key: "share" }); paint(); }
export async function openShare(id: string) { const s = sessionsRepo.get(id) || await sessionsRepo.load(id); if (!s) return toast("Os detalhes deste treino não estão neste celular."); const o = P.filter(p => countSets(s, p)); if (!o.length) return toast("Este treino não tem séries registradas para mostrar."); open((w, k) => shareData(s, w, k), o, o.some(p => shareData(s, [p], true).heroLabel.startsWith("quilos"))); }
export const openMonth = (d: ShareData) => open(() => d, ["ela"], false);
const upd = () => { redraw(); paint(); };
const ready = async () => { if (!url) await paint(); return url; };
const send = async (t: "instagram" | "any") => { const u = await ready(); if (!u) return; const r = await shareTo(u, t); if (r === "sem-app") toast("O Instagram não está instalado neste celular. Use “Outro app” ou salve a imagem."); else if (r === "erro") toast("Não deu para abrir. Salve a imagem e poste por lá."); };
on({
  "sh-open": v => openShare(v), "sh-fmt": v => { format = v; upd(); }, "sh-who": v => { who = v; upd(); }, "sh-kg": () => { kg = !kg; upd(); }, "sh-cor": () => { bg = "cor"; upd(); },
  "sh-pic": async () => { const u = await pickImage(); if (!u) return; try { photo = await load(u); bg = "foto"; upd(); } catch { toast("Não consegui abrir essa foto. Tente outra."); } },
  "sh-ig": () => send("instagram"), "sh-any": () => send("any"), "sh-save": async () => { const u = await ready(); if (u) toast(await saveImage(u) ? "Imagem salva na galeria" : "Não deu para salvar a imagem."); }
});
export { esc, icon };
