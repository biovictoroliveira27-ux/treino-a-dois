import { Person, P, clone, uid, slug, DIAS3 } from "./util";
import { parseSeries } from "./progression";
import { getEx, resolveLegacy, findByName, hasEx, Exercise } from "./exerciseLibrary";
import DEFAULT from "./legacy/defaultDays.json";

/** O que uma pessoa faz num exercício do treino. mu: medida (reps, s, m). nk: sem carga. */
export interface Pres { ex: string; v?: string; s: string; rest: number; t: string; nk: boolean; mu: "reps" | "s" | "m"; d?: string }
export interface Item { k: string; n: string; ela?: Pres; ele?: Pres; since?: string; video?: string }
export interface Workout { id: string; code: string; title: string; focus: string; time: string; note: string; dow: number | null; items: Item[] }
export interface Plan { id: string; name: string; active: boolean; mode: "sequence" | "fixed"; workouts: Workout[]; archived?: boolean; gest?: boolean; /** fase da gestação em uso (1 a 5) */ phase?: number; at?: number }

const NK: Record<string, string> = { "Prancha frontal": "s", "Prancha lateral": "s", "Anjo na parede": "reps", "Curl-up de McGill": "reps", "Bird-dog": "reps", "Dead bug": "reps" };
/** Mesmas regras da 4.5 para séries, medida e descanso. */
export function legacyPres(e: any, o: any): Pres {
  let nk = o.nk, u = o.u;
  if (nk === undefined && (e.n in NK || /Flexão de braço/.test(o.v || ""))) { nk = true; u = NK[e.n] || "reps"; }
  const mu = u === "m" || /\d\s*m\b/.test(o.s) ? "m" : u === "s" ? "s" : "reps";
  const r = (o.d || "").match(/(\d+)(?:[–-]\d+)?\s*(s|min)/);
  const rest = o.rs != null ? +o.rs : /descanso del[ea]/.test(o.d || "") ? 0 : r ? +r[1] * (r[2] === "min" ? 60 : 1) : 60;
  const p: Pres = { ex: resolveLegacy(e.n, o.v || "").ex.id, s: o.s, rest, t: o.t || "", nk: !!nk, mu };
  if (o.v) p.v = o.v; if (o.d) p.d = o.d;
  return p;
}
export function legacyWorkout(d: any, onNew?: (e: Exercise) => void): Workout {
  return {
    id: d.id, code: codeOf(d.chip, d.title), title: d.title, focus: d.focus || "", time: d.time || "", note: d.note || "", dow: d.dow ?? null,
    items: d.ex.map((e: any, i: number) => {
      const it: Item = { k: e.k ?? String(i), n: e.n };
      if (e.since) it.since = e.since; if (e.video) it.video = e.video;
      P.forEach(p => { if (!e[p]) return; const r = resolveLegacy(e.n, e[p].v || ""); if (r.created && onNew) onNew(r.ex); it[p] = legacyPres(e, e[p]); });
      return it;
    })
  };
}
export const codeOf = (chip: string, title: string) => (chip || "").split("·")[1]?.trim() || (title.match(/^([A-Z])\b/) || [])[1] || title.slice(0, 3).toUpperCase();
export const legacyDefault = () => clone(DEFAULT) as any[];
export const defaultPlan = (id = "original", name = "Plano original"): Plan => ({ id, name, active: false, mode: "sequence", gest: true, workouts: legacyDefault().map(d => legacyWorkout(d)) });

export const series = (o: Pres) => parseSeries(o.s);
export const isFit = (o?: Pres) => !!o && o.rest === 0;
export const metaText = (o: Pres) => o.s;
export const itemName = (it: Item, p?: Person) => p && it[p] ? getEx(it[p]!.ex).name : it.n;
/** Os treinos têm nome de músculo. Planos e registros antigos guardam "Empurrar" e "Puxar": só a exibição muda. */
export const named = (t: string) => (t || "").replace(/\bEmpurrar\b/g, "Peito e ombro").replace(/\bPuxar\b/g, "Costas e bíceps").replace(/\bfull\s?body\b/gi, "Full body");
export const shortTitle = (w: { title: string }) => named(w.title).replace(/^[A-Z]\s*·\s*/, "");
export const fullTitle = (w: { code: string; title: string }) => (/^[A-Z]\s*·/.test(w.title) ? named(w.title) : `${w.code} · ${named(w.title)}`);
export const newItem = (ex: Exercise, persons: Person[] = P): Item => {
  const nk = !(ex.unit === "kg" || ex.unit === "br"), it: Item = { k: `${slug(ex.name).slice(0, 24)}-${uid()}`, n: ex.name };
  persons.forEach(p => { it[p] = { ex: ex.id, s: nk && ex.unit === "s" ? "3 × 30" : "3 × 12", rest: 60, t: "", nk, mu: (nk ? ex.unit : "reps") as any }; });
  return it;
};

export function exportPlan(p: Plan) {
  return JSON.stringify({ app: "spotter", versao: 5, nome: p.name, modo: p.mode, ...(p.gest ? { gestacao: true } : {}), treinos: p.workouts.map(w => ({ codigo: w.code, titulo: w.title, foco: w.focus, tempo: w.time, nota: w.note, dow: w.dow, exercicios: w.items.map(it => { const o: any = { nome: it.n, k: it.k }; if (it.video) o.video = it.video; P.forEach(q => { const x = it[q]; if (x) o[q] = { exercicio: getEx(x.ex).name, series: x.s, descanso: x.rest, dica: x.t, ...(x.v ? { variacao: x.v } : {}), ...(x.nk ? { medida: x.mu } : {}) }; }); return o; }) })) });
}

const str = (x: any, max = 600) => String(x ?? "").replace(/[<>]/g, "").trim().slice(0, max);
/** Lê o código da 5.0 e também o da 4.5 ("treino-a-dois"). Devolve o plano e os exercícios novos criados. */
export function parsePlan(text: string): { plan: Plan; created: Exercise[] } {
  let raw: any; const a = text.indexOf("{"), b = text.lastIndexOf("}");
  try { raw = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error("O código está incompleto ou com erro. Copie tudo, da primeira chave até a última."); }
  const list = raw.treinos || raw.days || raw.dias;
  if (!Array.isArray(list) || !list.length) throw new Error("Não encontrei treinos nesse código.");
  const created = new Map<string, Exercise>(), dows = new Set<number>();
  const workouts = list.map((d: any, i: number): Workout => {
    const title = str(d.titulo || d.title || `Treino ${String.fromCharCode(65 + i)}`, 60), exs = d.exercicios || d.ex;
    if (!Array.isArray(exs) || !exs.length) throw new Error(`${title}: nenhum exercício.`);
    let dow = d.dow == null || d.dow === "" || !(+d.dow >= 0 && +d.dow <= 6) ? null : +d.dow; if (dow != null && dows.has(dow)) dow = null; if (dow != null) dows.add(dow);
    const used = new Set<string>();
    const items = exs.map((e: any, j: number): Item => {
      const n = str(e.nome || e.n, 100); if (!n) throw new Error(`${title}, exercício ${j + 1}: falta o nome.`);
      let k = str(e.k, 60).replace(/[^\w-]/g, "") || slug(n); while (used.has(k)) k += "-2"; used.add(k);
      const it: Item = { k, n }; if (/^https:\/\//.test(e.video || "")) it.video = str(e.video, 300);
      P.forEach(p => {
        const o = e[p]; if (!o) return;
        const s = str(typeof o.series === "string" && /[×x]/.test(o.series) ? o.series : o.s || (o.series && o.reps ? `${o.series} × ${o.reps}` : ""), 60).replace(/^(\d+)\s*x/, "$1 ×");
        if (!/^\d+\s*×\s*\d+/.test(s)) throw new Error(`${n}: escreva as séries no formato "3 × 12".`);
        const v = str(o.variacao || o.v, 120), named = str(o.exercicio, 120);
        const hit = named ? findByName(named) : null, r = hit ? { ex: hit, created: false } : resolveLegacy(named || n, named ? "" : v);
        if (r.created) created.set(r.ex.id, r.ex);
        const base = legacyPres({ n }, { s, d: o.d || "", rs: o.descanso ?? o.rs, t: str(o.dica || o.t), v, nk: o.nk, u: o.u });
        const mu = o.medida || (r.ex.unit !== "kg" && r.ex.unit !== "br" ? r.ex.unit : null);
        it[p] = { ...base, ex: r.ex.id, rest: Math.max(0, Math.min(900, base.rest || 0)), ...(mu ? { nk: true, mu } : {}) };
      });
      if (!it.ela && !it.ele) throw new Error(`${n}: falta o treino de ela ou dele.`);
      return it;
    });
    return { id: `w-${uid()}`, code: str(d.codigo || codeOf(d.chip, title), 4) || String.fromCharCode(65 + i), title, focus: str(d.foco || d.focus, 120), time: str(d.tempo || d.time, 40), note: str(d.nota || d.note, 600), dow, items };
  });
  return { plan: { id: `p-${uid()}`, name: str(raw.nome, 40) || "Plano importado", active: false, mode: raw.modo === "fixed" ? "fixed" : "sequence", workouts, ...(raw.gestacao ? { gest: true } : {}) }, created: [...created.values()] };
}
export const dowLabel = (d: number | null) => (d == null ? "" : DIAS3[d]);
export { hasEx };
