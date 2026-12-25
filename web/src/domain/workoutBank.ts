import { Person, P } from "./util";
import { getEx, substitutes, original, Muscle } from "./exerciseLibrary";
import { Item, Pres, Workout, Plan, isFit } from "./plan";
import { parseSeries } from "./progression";

export type Where = "academia" | "halteres" | "corpo";
export const WHERE: Record<Where, string> = { academia: "Academia completa", halteres: "Só halteres", corpo: "Sem aparelho" };
export const GROUPS: Record<string, string> = { empurrar: "Empurrar", puxar: "Puxar", pernas: "Pernas", gluteo: "Glúteo", peito: "Peito", costas: "Costas", ombro: "Ombro", bracos: "Braços", core: "Core", superior: "Superiores", completo: "Corpo todo", gestacao: "Gestação" };
export interface Tpl { id: string; code: string; name: string; group: string; where: Where; focus: string; items: { ex: string; s: string; rest: number }[] }

// id | código | nome | grupo | onde | foco | exercício séries×reps descanso; ...
const RAW = `
empurrar-forca|EF|Empurrar pesado|empurrar|academia|Supino e desenvolvimento com carga alta|supino-reto-barra 4x5-8 150;desenvolvimento-barra 3x6-8 120;supino-inclinado-halteres 3x8-10 90;elevacao-lateral 3x12-15 60;triceps-testa 3x8-12 75
empurrar-volume|EV|Empurrar em volume|empurrar|academia|Peito, ombro e tríceps com mais repetições|supino-inclinado-halteres 4x8-12 90;supino-maquina 3x10-12 75;crucifixo-cross 3x12-15 60;elevacao-lateral-polia 4x12-15 45;triceps-corda 3x12-15 45;triceps-frances-polia 3x12-15 45
empurrar-maquinas|EM|Empurrar nas máquinas|empurrar|academia|Tudo guiado, bom para dia cansado|supino-maquina 3x10-12 75;supino-inclinado-maquina 3x10-12 75;peck-deck 3x12-15 60;desenvolvimento-maquina 3x10-12 75;elevacao-lateral-maquina 3x12-15 45;triceps-maquina 3x12-15 45
empurrar-halteres|EH|Empurrar com halteres|empurrar|halteres|Só um par de halteres e um banco|supino-reto-halteres 4x8-12 90;supino-inclinado-halteres 3x8-12 90;desenvolvimento-halteres 3x8-12 75;elevacao-lateral 3x12-15 45;triceps-frances-halter 3x10-12 60
empurrar-corpo|EC|Empurrar sem aparelho|empurrar|corpo|Flexões em ângulos diferentes|flexao-braco 4x8-15 75;flexao-inclinada 3x12-15 60;flexao-pike 3x6-10 75;flexao-fechada 3x8-12 60;prancha-toque 3x16 45
puxar-forca|PF|Puxar pesado|puxar|academia|Barra fixa e remada curvada|barra-fixa 4x5-8 150;remada-curvada 4x6-8 120;puxada-triangulo 3x8-10 90;face-pull 3x15 45;rosca-direta-barra 3x8-10 75
puxar-volume|PV|Puxar em volume|puxar|academia|Costas e bíceps com mais repetições|puxada-frontal 4x10-12 75;remada-baixa 4x10-12 75;pullover-polia 3x12-15 60;crucifixo-invertido 3x15 45;rosca-inclinada 3x10-12 60;rosca-martelo-corda 3x12-15 45
puxar-maquinas|PM|Puxar nas máquinas|puxar|academia|Peito apoiado, lombar descansada|puxada-articulada 3x10-12 75;remada-maquina 3x10-12 75;remada-articulada 3x10-12 75;crucifixo-invertido 3x12-15 45;rosca-scott 3x10-12 60;rosca-maquina 2x12-15 45
puxar-halteres|PH|Puxar com halteres|puxar|halteres|Remadas e roscas com um par de halteres|remada-unilateral 4x8-12 75;remada-halteres-apoiada 3x10-12 75;crucifixo-invertido-halteres 3x12-15 45;encolhimento 3x12-15 45;rosca-alternada 3x10-12 60;rosca-martelo 3x10-12 45
puxar-elastico|PE|Puxar com elástico|puxar|corpo|Cabe na mala: só um elástico|puxada-elastico 3x12-15 60;remada-elastico 4x12-15 60;puxar-elastico 3x15-20 45;face-pull-elastico 3x15 45;rosca-elastico 3x15 45
pernas-forca|LF|Pernas pesado|pernas|academia|Agachamento e stiff com carga alta|agachamento-livre 4x5-8 180;stiff-barra 3x6-8 150;leg-press-45 3x8-10 120;mesa-flexora 3x8-10 75;panturrilha-em-pe 4x8-12 60
quadriceps-foco|Q|Quadríceps em foco|pernas|academia|Frente da coxa do começo ao fim|agachamento-hack 4x8-10 120;leg-pes-baixos 3x10-12 90;afundo-bulgaro 3x8-10 90;cadeira-extensora 4x12-15 60;panturrilha-sentado 3x12-15 45
posterior-foco|PC|Posterior em foco|pernas|academia|Parte de trás da coxa e glúteo|stiff-barra 4x8-10 120;mesa-flexora 4x10-12 75;stiff-unilateral 3x10 75;flexora-em-pe 3x12-15 45;hiperextensao 3x12-15 60
pernas-maquinas|LM|Pernas nas máquinas|pernas|academia|Sem barra nas costas|leg-press-45 4x10-12 90;cadeira-extensora 3x12-15 60;cadeira-flexora 3x12-15 60;cadeira-abdutora 3x15 45;cadeira-adutora 3x15 45;panturrilha-sentado 3x12-15 45
pernas-halteres|LH|Pernas com halteres|pernas|halteres|Agachamento, afundo e stiff|agachamento-goblet 4x10-12 75;stiff-halteres 4x10-12 75;afundo-reverso 3x10 75;agachamento-sumo-halter 3x12-15 60;panturrilha-unilateral 3x12-15 45
pernas-corpo|LC|Pernas sem aparelho|pernas|corpo|Só o peso do corpo, até queimar|agachamento-peso-corpo 4x20 60;bulgaro-corpo 3x12 60;ponte-gluteo 3x20 45;step-up-corpo 3x12 60;isometria-parede 3x40 60;panturrilha-degrau 3x20 30
gluteo-forca|GF|Glúteo pesado|gluteo|academia|Elevação pélvica como prato principal|elevacao-pelvica 4x6-10 120;agachamento-sumo-barra 3x8-10 120;stiff-halteres 3x10-12 90;gluteo-polia 3x12 45;cadeira-abdutora 3x15-20 45
gluteo-isolado|GI|Glúteo isolado|gluteo|academia|Coice, abdução e polia|gluteo-maquina 4x12 60;abdutora-inclinada 4x15-20 45;pull-through 3x12-15 60;kickback-lateral 3x12-15 45;abducao-polia 3x15 45
gluteo-elastico-casa|GE|Glúteo com elástico|gluteo|corpo|Sala de casa e uma faixa elástica|ponte-gluteo 4x15-20 45;gluteo-elastico 3x15 30;abducao-elastico 3x20 45;concha 3x20 30;hidrante 3x15 30
peito-foco|PT|Peito em foco|peito|academia|Reto, inclinado e isolador|supino-reto-halteres 4x8-10 120;supino-inclinado-barra 3x8-10 105;supino-articulado 3x10-12 75;cross-baixo 3x12-15 60;peck-deck 3x15 45
peito-inclinado|PI|Peito alto|peito|academia|Parte de cima do peito|supino-inclinado-smith 4x8-10 105;crucifixo-inclinado 3x10-12 75;cross-baixo 4x12-15 60;supino-inclinado-maquina 3x12 60
costas-largura|CL|Costas: largura|costas|academia|Puxadas e pullover|puxada-aberta 4x8-12 90;puxada-supinada 3x10-12 75;puxada-unilateral 3x12 60;pullover-corda 3x12-15 60;suspensao-barra 3x30 45
costas-espessura|CE|Costas: espessura|costas|academia|Remadas em três ângulos|remada-cavalinho 4x8-10 105;remada-aberta 3x10-12 75;remada-unilateral 3x10-12 60;encolhimento-barra 3x12-15 60;face-pull 3x15 45
ombro-foco|OM|Ombro em foco|ombro|academia|As três partes do ombro|desenvolvimento-halteres 4x8-10 105;elevacao-lateral-polia 4x12-15 45;elevacao-lateral-inclinada 3x12-15 45;crucifixo-invertido 4x12-15 45;elevacao-frontal-polia 2x12-15 45
ombro-halteres|OH|Ombro com halteres|ombro|halteres|Curto e completo|desenvolvimento-arnold 4x8-12 75;elevacao-lateral 4x12-15 45;crucifixo-invertido-halteres 3x15 45;elevacao-frontal 2x12 45
ombro-postura|OP|Ombro e postura|ombro|academia|Abre o peito e solta os ombros|face-pull 4x15 45;crucifixo-invertido-polia 3x15 45;rotacao-externa 3x15 30;anjo-parede 3x10 30;elevacao-y 3x12 45;remada-aberta 3x12 60
bracos-supersets|BS|Braços em dupla|bracos|academia|Bíceps e tríceps alternados|rosca-direta-w 4x8-12 45;triceps-corda 4x10-12 45;rosca-inclinada 3x10-12 45;triceps-frances-polia 3x10-12 45;rosca-martelo-corda 3x12-15 45;triceps-supinado 3x12-15 45
biceps-foco|BI|Bíceps em foco|bracos|academia|Alongado, encurtado e antebraço|rosca-bayesiana 4x10-12 60;rosca-scott 3x8-12 60;rosca-martelo-cruzada 3x10-12 45;rosca-21 2x21 75;rosca-punho 3x15 30
triceps-foco|TR|Tríceps em foco|bracos|academia|As três cabeças do tríceps|supino-fechado 4x6-10 105;triceps-frances-polia 3x10-12 60;triceps-barra-polia 3x10-12 60;triceps-corda-unilateral 3x12-15 45
bracos-halteres|BH|Braços com halteres|bracos|halteres|Um par de halteres resolve|rosca-direta-halteres 3x10-12 45;triceps-testa-halteres 3x10-12 45;rosca-zottman 3x10 45;triceps-coice 3x12-15 45;rosca-concentrada 2x12 30;triceps-frances-unilateral 2x12 30
core-forca|C1|Core forte|core|academia|Anti-rotação e carga|pallof 3x12 45;abdominal-polia 4x10-15 60;mala 3x30 60;prancha-lateral 3x30 30;abdominal-barra 3x10-15 60
core-chao|C2|Core no chão|core|corpo|15 minutos num tapete|dead-bug 3x10 30;prancha-frontal 3x40 30;bird-dog 3x10 30;abdominal-bicicleta 3x20 30;hollow 3x20 30
core-lombar|C3|Core e lombar|core|corpo|Estabilidade para proteger a coluna|curl-up-mcgill 3x8 30;prancha-lateral 3x25 30;bird-dog 3x8 30;superman 3x12 30;gato-camelo 2x8 20
superior-forca|SF|Superiores pesado|superior|academia|Empurrar e puxar com carga|supino-reto-barra 4x5-8 150;remada-curvada 4x6-8 120;desenvolvimento-halteres 3x8-10 90;puxada-supinada 3x8-10 90;rosca-direta-w 2x10 45;triceps-corda 2x12 45
superior-volume|SV|Superiores em volume|superior|academia|Peito, costas, ombro e braços|supino-inclinado-halteres 3x10-12 75;puxada-frontal 3x10-12 75;peck-deck 3x12-15 45;remada-maquina 3x10-12 75;elevacao-lateral 3x15 45;rosca-martelo 2x12 45;triceps-frances-polia 2x12 45
superior-halteres|SH|Superiores com halteres|superior|halteres|Peito, costas e ombro num canto só|supino-reto-halteres 4x10-12 75;remada-unilateral 4x10-12 60;desenvolvimento-arnold 3x10 75;crucifixo-invertido-halteres 3x15 45;rosca-alternada 2x12 45;triceps-frances-halter 2x12 45
completo-a|F1|Corpo todo A|completo|academia|Agachar, empurrar e puxar|agachamento-livre 3x6-10 150;supino-reto-halteres 3x8-12 90;remada-baixa 3x10-12 75;mesa-flexora 3x10-12 60;elevacao-lateral 2x15 45;abdominal-polia 2x15 45
completo-b|F2|Corpo todo B|completo|academia|Dobradiça, ombro e puxada|stiff-barra 3x8-10 120;desenvolvimento-maquina 3x10-12 75;puxada-triangulo 3x10-12 75;leg-press-45 3x12 90;crucifixo-cross 2x15 45;pallof 2x12 45
completo-c|F3|Corpo todo C|completo|academia|Tudo em máquina e polia|leg-press-horizontal 3x12 75;supino-maquina 3x10-12 75;remada-articulada 3x10-12 75;cadeira-flexora 3x12 60;elevacao-lateral-maquina 2x15 45;triceps-corda 2x15 45;rosca-polia 2x15 45
completo-halteres|FH|Corpo todo com halteres|completo|halteres|Hotel ou academia pequena|agachamento-goblet 3x12 60;supino-reto-halteres 3x10-12 60;remada-unilateral 3x12 60;stiff-halteres 3x12 60;desenvolvimento-halteres 2x12 60;prancha-frontal 2x40 30
completo-corpo|FC|Corpo todo sem aparelho|completo|corpo|Quarto de hotel, parque ou sala|agachamento-peso-corpo 4x20 45;flexao-braco 4x8-15 60;afundo-estatico 3x12 45;superman 3x15 30;ponte-gluteo 3x20 30;prancha-frontal 3x40 30
rapido-20|R1|20 minutos, academia|completo|academia|Quatro exercícios e pronto|leg-press-45 3x12 60;supino-maquina 3x12 45;puxada-frontal 3x12 45;prancha-frontal 2x40 30
rapido-corpo|R2|15 minutos em casa|completo|corpo|Circuito curto, pouco descanso|agachamento-peso-corpo 3x20 20;flexao-inclinada 3x12 20;ponte-gluteo 3x20 20;escalador 3x30 30
condicionamento|CD|Condicionamento|completo|academia|Força com o coração acelerado|swing 4x15 45;agachamento-goblet 4x12 45;remada-unilateral 3x12 45;caminhada-fazendeiro 4x30 60;escalador 3x30 45
gestacao-corpo|G1|Gestação: corpo todo|gestacao|academia|Sentada ou em pé, intensidade moderada|leg-press-horizontal 3x12-15 75;supino-maquina 3x12 75;remada-baixa 3x12 75;cadeira-flexora 2x15 60;elevacao-lateral-sentado 2x15 60;pallof 2x10 60
gestacao-inferior|G2|Gestação: pernas e glúteo|gestacao|academia|Estabilidade da pelve|agachamento-goblet 3x12 90;cadeira-abdutora 3x15 60;gluteo-polia 3x12 60;cadeira-extensora 2x15 60;panturrilha-em-pe 2x15 45
gestacao-postura|G3|Gestação: costas e postura|gestacao|academia|Alivia ombros e parte alta das costas|puxada-triangulo 3x12 75;remada-maquina 3x12 75;face-pull 3x15 60;crucifixo-invertido-polia 2x15 60;anjo-parede 2x10 45;respiracao-diafragmatica 3x8 45
gestacao-casa|G4|Gestação: em casa|gestacao|corpo|Cadeira, parede e elástico|agachamento-cadeira 3x12 60;flexao-parede 3x12 60;remada-elastico 3x15 60;concha 2x15 45;marcha-sentada 2x16 45;elevacao-assoalho 3x8 45
`;
export const BANK: Tpl[] = RAW.trim().split("\n").map(l => { const [id, code, name, group, where, focus, it] = l.split("|"); return { id, code, name, group, where: where as Where, focus, items: it.split(";").map(x => { const [ex, s, rest] = x.trim().split(" "); return { ex, s: s.replace("x", " × ").replace("-", "–"), rest: +rest }; }) }; });

/** Versão de uma pessoa. careful: gestação, troca o que deve ser evitado e modera séries e descanso. */
function pres(ex: string, s: string, rest: number, careful: boolean, used: Set<string>): { p: Pres | null; swapped: boolean } {
  let id = ex, swapped = false; const bad = (x: string) => getEx(x).avoid || original(x)?.avoid;
  if (careful && bad(ex)) { const alt = substitutes(ex, { careful: true }).find(x => !used.has(x.id)); if (!alt) return { p: null, swapped: true }; id = alt.id; swapped = true; }
  used.add(id); const e = getEx(id), nk = !(e.unit === "kg" || e.unit === "br"), was = getEx(ex), sameUnit = (e.unit === "s") === (was.unit === "s"); const r = parseSeries(s); let txt = sameUnit ? s : e.unit === "s" ? `${r.n} × 30` : `${r.n} × 12`;
  if (careful) { const q = parseSeries(txt); txt = `${Math.min(3, q.n)} × ${e.unit === "s" ? Math.min(30, q.hi || 30) : nk ? Math.min(15, q.hi || 12) : q.hi < 12 ? "12" : q.hi > 15 ? "15" : `${q.lo < 12 ? 12 : q.lo}${q.hi > 12 && q.lo !== q.hi ? "–" + q.hi : ""}`}`; rest = Math.max(60, Math.min(90, rest)); }
  return { p: { ex: id, s: txt, rest, t: "", nk, mu: (nk ? e.unit : "reps") as any }, swapped };
}
export function toWorkout(t: Tpl, careful: Partial<Record<Person, boolean>> = {}): { w: Workout; swaps: number } {
  let swaps = 0; const used: Record<Person, Set<string>> = { ela: new Set(t.items.filter(i => !getEx(i.ex).avoid).map(i => i.ex)), ele: new Set() };
  const items: Item[] = t.items.map((x, i) => { const it: Item = { k: `${t.id}-${i}`, n: getEx(x.ex).name }; P.forEach(p => { const r = pres(x.ex, x.s, x.rest, !!careful[p], used[p]); if (r.swapped) swaps++; if (r.p) it[p] = r.p; }); return it; });
  return { w: { id: `b-${t.id}`, code: t.code, title: t.name, focus: t.focus, time: "", note: "", dow: null, items }, swaps };
}
export const minutes = (w: { items: Item[] }, ps: Person[] = P) => { const t = Math.max(0, ...ps.map(p => w.items.reduce((a, it) => { const o = it[p]; return a + (o ? parseSeries(o.s).n * (40 + (isFit(o) ? 0 : o.rest)) : 0); }, 0))); return Math.max(10, Math.round(t / 300) * 5); };
/** Séries por músculo, para pintar o corpo. O músculo principal vale 1. */
export const muscleLoad = (w: { items: Item[] }, ps: Person[] = P) => { const m: Partial<Record<Muscle, number>> = {}; w.items.forEach(it => { const seen: any = {}; ps.forEach(p => { if (it[p]) { const k = getEx(it[p]!.ex).muscle; seen[k] = Math.max(seen[k] || 0, parseSeries(it[p]!.s).n); } }); Object.keys(seen).forEach(k => { m[k as Muscle] = (m[k as Muscle] || 0) + seen[k]; }); }); return m; };

export interface Program { id: string; name: string; days: string; text: string; list: string[] }
export const PROGRAMS: Program[] = [
  { id: "abc", name: "ABC clássico", days: "3 a 6 treinos na semana", text: "Empurrar, puxar e pernas, um músculo por vez.", list: ["empurrar-volume", "puxar-volume", "pernas-forca"] },
  { id: "abcde", name: "ABCDE", days: "5 treinos na semana", text: "Um grupo por dia, com muito volume em cada um.", list: ["peito-foco", "costas-largura", "quadriceps-foco", "ombro-foco", "bracos-supersets"] },
  { id: "ul", name: "Superior e inferior", days: "4 treinos na semana", text: "Dois dias pesados e dois de volume.", list: ["superior-forca", "pernas-forca", "superior-volume", "pernas-maquinas"] },
  { id: "full3", name: "Corpo todo", days: "2 a 3 treinos na semana", text: "Para semanas corridas: cada treino cobre tudo.", list: ["completo-a", "completo-b", "completo-c"] },
  { id: "gluteo4", name: "Glúteo e pernas", days: "4 treinos na semana", text: "Três dias de inferiores e um de superiores.", list: ["gluteo-forca", "superior-volume", "posterior-foco", "gluteo-isolado"] },
  { id: "halteres", name: "Só com halteres", days: "3 a 4 treinos na semana", text: "Empurrar, puxar, pernas e corpo todo sem máquinas.", list: ["empurrar-halteres", "pernas-halteres", "puxar-halteres", "completo-halteres"] },
  { id: "viagem", name: "Viagem", days: "2 a 4 treinos na semana", text: "Sem academia: peso do corpo e um elástico.", list: ["completo-corpo", "empurrar-corpo", "pernas-corpo", "puxar-elastico"] },
  { id: "maquinas", name: "Semana leve", days: "3 treinos na semana", text: "Tudo em máquina, para recuperar sem parar.", list: ["empurrar-maquinas", "pernas-maquinas", "puxar-maquinas"] },
  { id: "gestacao", name: "Gestação a dois", days: "3 treinos na semana", text: "Moderado, sentada ou em pé, para fazerem juntos.", list: ["gestacao-corpo", "gestacao-inferior", "gestacao-postura"] }
];
export const tpl = (id: string) => BANK.find(b => b.id === id);
export function programPlan(pr: Program, careful: Partial<Record<Person, boolean>>, uid: () => string): Plan { return { id: `p-${uid()}`, name: pr.name, active: false, mode: "sequence", workouts: pr.list.map(id => toWorkout(tpl(id)!, careful).w), ...(careful.ela || pr.id === "gestacao" ? { gest: true } : {}) }; }
