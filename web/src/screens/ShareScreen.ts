import { esc, icon, on, sheet, head, seg, toggle, toast, redraw } from "../design-system/components/ui";
import { MARK, BRAND } from "../design-system/components/ui";
import { sessionsRepo } from "../data/repositories";
import { countSets } from "../domain/session";
import { ShareData, shareData } from "../domain/share";
import { Person, P, MESES } from "../domain/util";
import { shareTo, saveImage, pickImage } from "../native/bridge";

/* A imagem é desenhada no próprio celular; a foto escolhida não sai dele até vocês postarem. */
let make: (w: Person[], kg: boolean) => ShareData, opts: Person[] = [], who = "both", kg = true, hasKg = true, format = "story", photo: HTMLImageElement | null = null, bg = "cor", url = "", job = 0;
const W = 1080, H = () => (format === "story" ? 1920 : 1350);
const C = { ink: "#10201C", ela: "#0A665E", ele: "#A84408", white: "#FFFFFF" };
type G = CanvasRenderingContext2D;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Texto que encolhe até caber na largura. */
function T(g: G, t: string, x: number, y: number, s: number, o: { w?: string; st?: string; col?: string; al?: CanvasTextAlign; max?: number } = {}) { const { w = "700", st = "expanded", col = C.white, al = "left", max = W - 2 * x } = o; g.fillStyle = col; g.textAlign = al; for (; ; s -= 2) { g.font = `${w} ${st} ${s}px Archivo`; if (s < 24 || g.measureText(t).width <= max) break; } g.fillText(t, x, y); return g.measureText(t).width; }
/** A marca na imagem: uma cor só (`b` vazio) ou as duas peças. h = diâmetro. */
function mark(g: G, x: number, y: number, h: number, a: string, b = "") { const k = h / (2 * MARK.r); g.save(); g.translate(x, y); g.scale(k, k); if (!b) { g.fillStyle = a; g.fill(new Path2D(MARK.one)); } else { g.fillStyle = b; g.fill(new Path2D(MARK.base)); g.fill(new Path2D(MARK.b)); g.fillStyle = a; g.fill(new Path2D(MARK.a)); } g.restore(); }
/** Quebra em até duas linhas, no espaço que deixa as linhas mais parecidas. */
function lines(g: G, t: string, s: number, max: number): string[] { g.font = `800 expanded ${s}px Archivo`; if (g.measureText(t).width <= max || !t.includes(" ")) return [t]; const w = t.split(" "); let best = [t], m = 1e9; for (let i = 1; i < w.length; i++) { if (w[i - 1] === "e") continue; const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), x = Math.max(g.measureText(a).width, g.measureText(b).width); if (x < m) { m = x; best = [a, b]; } } return best; }
const PAPER = "#E9EDEB", GOLD = "#F2B632";
/** A pilha do dia: cada exercício é uma anilha enfiada na barra. Metade verde dela, metade laranja dele; o pino dourado marca recorde. */
function stack(g: G, d: ShareData, y0: number, y1: number, o: { names: boolean; cx: number; w: number; bar: string }) {
  const max = o.names ? 9 : 12, l = d.slabs.length > max ? [...d.slabs.slice(0, max - 1), { n: `Mais ${d.slabs.length - max + 1} exercícios`, w: 1, who: d.who } as ShareData["slabs"][0]] : d.slabs; if (!l.length) return;
  const cap = o.names ? 44 : 18, gap = o.names ? 10 : 6, sh = Math.min(o.names ? 128 : 30, (y1 - y0 - 2 * cap - gap * (l.length - 1)) / l.length), tot = sh * l.length + gap * (l.length - 1), y = y0 + (y1 - y0 - tot) / 2, top = Math.max(...l.map(x => x.w)), bw = o.names ? 30 : 12, r = Math.min(sh * .26, 24), cA = o.names ? C.ela : "#3DD6C6", cB = o.names ? C.ele : BRAND.b, f = Math.min(48, sh * .5);
  g.fillStyle = o.bar; g.beginPath(); g.roundRect(o.cx - bw / 2, y - cap, bw, tot + 2 * cap, bw / 3); g.fill();
  l.forEach((x, i) => { const yy = y + i * (sh + gap), hw = (o.w / 2) * (.58 + .42 * (x.w / top) ** 1.4), a = x.who.includes("ela") || !x.who.length, b = x.who.includes("ele") || !x.who.length;
    g.save(); g.beginPath(); g.roundRect(o.cx - hw, yy, 2 * hw, sh, r); g.clip(); g.fillStyle = a ? cA : cB; g.fillRect(o.cx - hw, yy, hw + 1, sh); g.fillStyle = b ? cB : cA; g.fillRect(o.cx, yy, hw, sh); g.restore();
    if (o.names) T(g, x.n.replace(/\s*\(.*\)$/, ""), o.cx, yy + sh / 2 + f * .35, f, { al: "center", w: "700", st: "semi-expanded", max: 2 * hw - (x.pr ? 150 : 56) });
    if (x.pr && o.names) { g.fillStyle = GOLD; g.beginPath(); g.arc(o.cx + hw - sh * .5, yy + sh / 2, Math.min(15, sh * .17), 0, 7); g.fill(); } });
}
export async function draw(d: ShareData, story: boolean, pic: HTMLImageElement | null): Promise<string> {
  const h = story ? 1920 : 1350, c = document.createElement("canvas"); c.width = W; c.height = h; const g = c.getContext("2d")!;
  await Promise.all(["800 60px Archivo", "900 200px Archivo", "500 40px Archivo"].map(f => document.fonts.load(f)));
  // As bordas do Story ficam atrás dos botões do Instagram: o texto mora entre topo e base seguros
  const X = 84, top = story ? 262 : 80, base = h - (story ? 330 : 80), ink = pic ? C.white : C.ink;
  g.fillStyle = PAPER; g.fillRect(0, 0, W, h);
  if (pic) { const k = Math.max(W / pic.width, h / pic.height), w = pic.width * k, ph = pic.height * k; g.drawImage(pic, (W - w) / 2, (h - ph) / 2, w, ph); const gr = g.createLinearGradient(0, h * .42, 0, h); gr.addColorStop(0, "rgba(16,32,28,0)"); gr.addColorStop(.4, "rgba(16,32,28,.72)"); gr.addColorStop(1, "rgba(16,32,28,.92)"); g.fillStyle = gr; g.fillRect(0, 0, W, h); }
  const when = d.date.length > 7 ? `${+d.date.slice(8)} de ${MESES[+d.date.slice(5, 7) - 1]}` : "", n = d.stats.length;
  // Rodapé: números, e a assinatura pequena
  const sig = (y: number) => { if (pic) mark(g, X + 24, y - 14, 48, C.white); else mark(g, X + 24, y - 14, 48, BRAND.a, BRAND.b); T(g, "Spotter", X + 62, y, 36, { w: "800", col: ink }); if (when) T(g, when, W - X, y, 36, { w: "500", st: "normal", al: "right", col: ink, max: 420 }); };
  const nums = (y: number, x0: number, x1: number) => { const cw = (x1 - x0) / n; d.stats.forEach(([a, b], i) => { const al = i === 0 ? "left" : i === n - 1 ? "right" : "center", x = i === 0 ? x0 : i === n - 1 ? x1 : (x0 + x1) / 2; T(g, a, x, y - 46, 124, { w: "900", st: "extra-condensed", al, col: ink, max: cw - 20 }); T(g, b, x, y, 36, { w: "500", st: "normal", al, col: ink, max: cw - 20 }); if (/^recorde/.test(b)) { g.font = "500 normal 36px Archivo"; const tw = g.measureText(b).width, lx = al === "left" ? x + tw + 24 : al === "right" ? x - tw - 24 : x + tw / 2 + 24; g.fillStyle = GOLD; g.beginPath(); g.arc(lx, y - 12, 11, 0, 7); g.fill(); } }); };
  if (pic) { sig(base); nums(base - 110, X, W - X); const s = story ? 124 : 104, l = lines(g, d.title, s, 640), y = base - 330; l.slice().reverse().forEach((t, i) => T(g, t, X - 4, y - i * s * .98, s, { w: "800", col: C.white, max: 640 })); stack(g, d, y - 380, y + 24, { names: false, cx: W - X - 110, w: 210, bar: C.white }); return c.toDataURL("image/jpeg", .93); }
  const s = story ? 150 : 116, l = lines(g, d.title, s, W - 2 * X); l.forEach((t, i) => T(g, t, X - 6, top + s * .74 + i * s * .96, s, { w: "800", col: ink }));
  sig(base); nums(base - (story ? 124 : 100), X, W - X);
  stack(g, d, top + s * .74 + (l.length - 1) * s * .96 + (story ? 44 : 30), base - (story ? 330 : 296), { names: true, cx: W / 2, w: W - 2 * 44, bar: C.ink });
  return c.toDataURL("image/jpeg", .93);
}
async function paint() { const my = ++job, d = make(who === "both" ? opts : [who as Person], kg); try { const u = await draw(d, format === "story", bg === "foto" ? photo : null); if (my !== job) return; url = u; const i = document.getElementById("sh-img") as HTMLImageElement | null; if (i) { i.src = u; i.hidden = false; } } catch (e) { console.warn("imagem", e); toast("Não deu para montar a imagem. Tente de novo."); } }
function view() {
  return `${head("Compartilhar treino")}<div class="shot ${format}"><img id="sh-img" ${url ? `src="${url}"` : "hidden"} alt="Prévia da imagem"></div>
    ${seg("sh-fmt", format, [["story", "Story"], ["feed", "Feed"]])}
    <div class="row"><button class="btn s ${bg === "cor" ? "" : "alt"} g" data-a="sh-cor" aria-pressed="${bg === "cor"}">Pilha do dia</button><button class="btn s ${bg === "foto" ? "" : "alt"} g" data-a="sh-pic" aria-pressed="${bg === "foto"}">${bg === "foto" ? "Trocar a foto" : "Usar uma foto"}</button></div>
    ${opts.length > 1 ? seg("sh-who", who, [["both", "Nós dois"], ["ela", "Só ela"], ["ele", "Só ele"]]) : ""}${hasKg ? toggle("sh-kg", "Mostrar o total de quilos", "", kg) : ""}
    <button class="btn" data-a="sh-ig">Postar no Instagram</button><div class="row"><button class="btn alt g" data-a="sh-save">Salvar imagem</button><button class="btn alt g" data-a="sh-any">Outro app</button></div>`;
}
function open(m: typeof make, o: Person[], k: boolean) { make = m; opts = o; who = o.length > 1 ? "both" : o[0]; hasKg = k; kg = k; format = "story"; bg = "cor"; photo = null; url = ""; sheet(view, { key: "share" }); paint(); }
export async function openShare(id: string) { const s = sessionsRepo.get(id) || await sessionsRepo.load(id); if (!s) return toast("Os detalhes deste treino não estão neste celular."); const o = P.filter(p => countSets(s, p)); if (!o.length) return toast("Este treino não tem séries registradas para mostrar."); open((w, k) => shareData(s, w, k), o, o.some(p => shareData(s, [p], true).stats[0][1] === "quilos")); }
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
