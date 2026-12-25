import { addDays, clone, slug, Person } from "./util";
import { getEx, okPreg, substitutes } from "./exerciseLibrary";
import type { Item, Plan, Pres, Workout } from "./plan";
import { parseSeries } from "./progression";

/*
 Fases do treino dela pela semana de gestação. É um guia de bem-estar: a obstetra libera, ajusta ou suspende.
 Base: Guia de Atividade Física para a População Brasileira (Ministério da Saúde, 2021), diretriz canadense SOGC/CSEP 2019
 (pelo menos 150 min por semana de atividade moderada, em 3 dias ou mais, combinando aeróbico e força) e NHS (não ficar deitada
 de barriga para cima por mais que alguns minutos, sobretudo depois de 16 semanas).
*/
export interface Phase { n: number; from: number; to: number; name: string; short: string; focus: string; why: string[]; perWeek: string }
export const PHASES: Phase[] = [
  { n: 1, from: 0, to: 13, name: "1º trimestre", short: "1º tri", focus: "Manter o hábito, respeitando enjoo e cansaço", perWeek: "3 a 5 treinos, conforme a disposição", why: ["Carga moderada, com 3 ou 4 repetições sobrando", "Nada de abdominal tradicional nem de prender a respiração"] },
  { n: 2, from: 14, to: 20, name: "2º trimestre, primeira parte", short: "2º tri", focus: "A fase de mais disposição: força com estabilidade", perWeek: "3 a 5 treinos", why: ["Leg press deitado sai; entra o horizontal, sentada", "Aparelhos que apertam o peito e a barriga dão lugar à polia", "Core de respiração, Pallof e apoio de joelhos", "Entra o cuidado com o assoalho pélvico"] },
  { n: 3, from: 21, to: 27, name: "2º trimestre, barriga crescendo", short: "Fim do 2º", focus: "Menos equilíbrio, mais apoio", perWeek: "3 a 4 treinos", why: ["Afundo sai: o centro de gravidade muda e o risco de queda aumenta", "Agachamento passa a ser até o banco", "Uma série a menos nos exercícios grandes", "Supino inclinado passa para a máquina, mais sentada"] },
  { n: 4, from: 28, to: 33, name: "3º trimestre", short: "3º tri", focus: "Sentada ou apoiada, com séries mais curtas", perWeek: "3 treinos; os outros são opcionais", why: ["Duas séries por exercício, carga mais leve", "Stiff e prancha saem", "Mais mobilidade de quadril e respiração", "Glúteo e costas ajudam a sustentar a barriga"] },
  { n: 5, from: 34, to: 42, name: "Reta final", short: "Reta final", focus: "Mover-se bem até o parto, sem cansar", perWeek: "2 ou 3 treinos curtos, só com liberação", why: ["Treinos de 20 a 25 minutos", "Respiração e soltar o assoalho pélvico, não só contrair", "Caminhada leve conta como treino"] }
];
export const phaseOf = (week: number) => PHASES.find(p => week >= p.from && week <= p.to) || PHASES[week > 42 ? 4 : 0];
/** ref: um dia em que se sabia a idade gestacional (semanas e dias). */
export interface GestRef { d: string; w: number; dd: number }
const diff = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
export const gestAge = (r: GestRef, on: string) => { const t = r.w * 7 + r.dd + diff(r.d, on); return { week: Math.floor(t / 7), day: ((t % 7) + 7) % 7, total: t }; };
export const weekStartDate = (r: GestRef, week: number) => addDays(r.d, week * 7 - (r.w * 7 + r.dd));

export const STOP = ["Sangramento ou perda de líquido", "Contrações regulares ou dolorosas, cólica ou dor na barriga", "Tontura, desmaio ou falta de ar que não passa com repouso", "Dor no peito ou dor de cabeça forte", "Dor ou inchaço em uma panturrilha", "O bebê mexendo menos que o habitual"];

// Dela, treino a treino. exercício séries×reps descanso [par: exercício dele no mesmo lugar]. Descanso 0 = no descanso dele.
const D: Record<number, Record<string, string>> = {
  2: {
    qui: "supino-maquina 3x12 75 supino-reto-barra;supino-inclinado-halteres 2x12 75 supino-inclinado-halteres;desenvolvimento-maquina 3x12 75 desenvolvimento-halteres;crucifixo-cross 2x15 60 crucifixo-cross;elevacao-lateral-sentado 2x15 60 elevacao-lateral;triceps-corda 2x15 60 triceps-corda;face-pull 3x15 0 face-pull;anjo-parede 2x10 0",
    sex: "agachamento-goblet 3x12 90 agachamento-livre;afundo-apoio 2x10 75 afundo-bulgaro;leg-press-horizontal 3x12 90 leg-press-45;cadeira-extensora 3x15 60 cadeira-extensora;gluteo-polia 3x12 60 gluteo-polia;panturrilha-em-pe 3x15 45 panturrilha-em-pe;pallof 3x10 0;elevacao-assoalho 3x8 0",
    sab: "puxada-frontal 3x12 75 puxada-frontal;remada-baixa 3x12 75 remada-curvada;pullover-polia 2x15 60 pullover-polia;crucifixo-invertido-polia 3x15 60 crucifixo-invertido;rosca-direta-w 2x12-15 60 rosca-direta-w;abraco-bebe 3x8 0;prancha-lateral-joelhos 2x20 0;bird-dog 2x8 0",
    dom: "stiff-halteres 3x12 90 stiff-barra;cadeira-flexora 3x12-15 60 mesa-flexora;flexao-parede 3x12 75 supino-inclinado-maquina;cadeira-abdutora 3x15 60;elevacao-lateral-polia 2x15 60 elevacao-lateral-polia;triceps-barra-polia 2x15 60 triceps-frances-polia;caminhada-fazendeiro 3x30 75",
    seg: "puxada-triangulo 3x12 75 barra-fixa;agachamento-sumo-halter 3x12 90 agachamento-hack;remada-aberta 3x12 75 remada-maquina;cadeira-extensora 2x15 60 cadeira-extensora;pallof 2x10 0;marcha-sentada 2x16 0"
  },
  3: {
    qui: "supino-maquina 3x12 75 supino-reto-barra;supino-inclinado-maquina 2x12 75 supino-inclinado-halteres;desenvolvimento-maquina 2x12 75 desenvolvimento-halteres;peck-deck 2x15 60 crucifixo-cross;elevacao-lateral-sentado 2x15 60 elevacao-lateral;triceps-corda 2x15 60 triceps-corda;face-pull 3x15 0 face-pull;anjo-parede 2x10 0",
    sex: "agachamento-banco-halter 3x12 90 agachamento-livre;abducao-polia 2x12 60 afundo-bulgaro;leg-press-horizontal 3x12 90 leg-press-45;cadeira-extensora 2x15 60 cadeira-extensora;gluteo-polia 2x12 60 gluteo-polia;panturrilha-em-pe 2x15 45 panturrilha-em-pe;pallof 2x10 0;elevacao-assoalho 3x8 0",
    sab: "puxada-frontal 3x12 75 puxada-frontal;remada-baixa 3x12 75 remada-curvada;crucifixo-invertido-polia 2x15 60 crucifixo-invertido;rosca-alternada-sentado 2x12 60 rosca-direta-w;abraco-bebe 3x8 0;prancha-lateral-joelhos 2x15 0;gato-camelo 2x8 0",
    dom: "stiff-halteres 2x12 90 stiff-barra;cadeira-flexora 3x12-15 60 mesa-flexora;flexao-parede 2x12 75 supino-inclinado-maquina;cadeira-abdutora 3x15 60;elevacao-lateral-sentado 2x15 60 elevacao-lateral-polia;triceps-barra-polia 2x15 60 triceps-frances-polia;caminhada-fazendeiro 2x20 75",
    seg: "puxada-triangulo 3x12 75 barra-fixa;agachamento-sumo-halter 2x12 90 agachamento-hack;remada-aberta 2x12 75 remada-maquina;cadeira-extensora 2x15 60 cadeira-extensora;pallof 2x10 0;marcha-sentada 2x16 0"
  },
  4: {
    qui: "supino-maquina 2x12-15 75 supino-reto-barra;peck-deck 2x15 60 supino-inclinado-halteres;desenvolvimento-maquina 2x12 75 desenvolvimento-halteres;elevacao-lateral-sentado 2x15 60 elevacao-lateral;triceps-corda 2x15 60 triceps-corda;face-pull-sentado 2x15 0 face-pull;abraco-bebe 2x8 0",
    sex: "agachamento-cadeira 2x12 90 agachamento-livre;leg-press-horizontal 2x12 90 leg-press-45;cadeira-extensora 2x15 60 cadeira-extensora;cadeira-abdutora 2x15 60 gluteo-polia;panturrilha-livre 2x15 45 panturrilha-em-pe;pallof-isometria 2x15 0;elevacao-assoalho 3x8 0",
    sab: "puxada-frontal 2x12 75 puxada-frontal;remada-baixa 2x12 75 remada-curvada;crucifixo-invertido-polia 2x15 60 crucifixo-invertido;rosca-alternada-sentado 2x12 60 rosca-direta-w;gato-camelo 2x8 0;mobilidade-quadril-bola 2x12 0",
    dom: "cadeira-flexora 2x12 75 mesa-flexora;gluteo-polia 2x10 60 stiff-barra;flexao-parede 2x12 60 supino-inclinado-maquina;elevacao-lateral-sentado 2x12 60 elevacao-lateral-polia;triceps-barra-polia 2x15 60 triceps-frances-polia;marcha-sentada 2x16 0;panturrilha-sentada-livre 2x20 0",
    seg: "puxada-triangulo 2x12 75 barra-fixa;agachamento-cadeira 2x10 90 agachamento-hack;remada-aberta 2x12 75 remada-maquina;cadeira-extensora 2x15 60 cadeira-extensora;abraco-bebe 2x8 0;elevacao-assoalho 2x8 0"
  },
  5: {
    qui: "supino-maquina 2x12 75 supino-reto-barra;elevacao-lateral-sentado 2x12 60 elevacao-lateral;face-pull-sentado 2x15 60 face-pull;deslizar-parede 2x10 0;abraco-bebe 2x8 0",
    sex: "agachamento-cadeira 2x10 90 agachamento-livre;cadeira-extensora 2x12 60 cadeira-extensora;panturrilha-livre 2x12 45 panturrilha-em-pe;elevacao-assoalho 2x8 0;mobilidade-quadril-bola 2x12 0",
    sab: "puxada-frontal 2x12 75 puxada-frontal;remada-baixa 2x12 75 remada-curvada;rosca-alternada-sentado 2x12 60 rosca-direta-w;gato-camelo 2x8 0;abraco-bebe 2x8 0",
    dom: "cadeira-flexora 2x12 75 mesa-flexora;flexao-parede 2x10 60 supino-inclinado-maquina;marcha-sentada 2x12 0;mobilidade-quadril-bola 2x12 0;tornozelo-circulos 2x12 0",
    seg: "puxada-triangulo 2x12 75 barra-fixa;agachamento-cadeira 2x8 90 agachamento-hack;panturrilha-sentada-livre 2x20 0;elevacao-assoalho 2x8 0;postura-crianca 2x30 0"
  }
};
// Instruções que mudam o jeito de fazer na gestação
const HOW: Record<string, string> = {
  "agachamento-goblet": "Pés um pouco mais afastados. Desça só até onde for confortável e suba soltando o ar. Se faltar equilíbrio, segure num apoio.",
  "leg-press-horizontal": "Pés mais afastados para dar espaço à barriga. Pare antes de as coxas encostarem nela. Solte o ar ao empurrar.",
  "supino-inclinado-halteres": "Encosto a 45° ou mais, nunca deitada reta. Se sentir tontura, sente-se.", "stiff-halteres": "Halteres leves, descida só até o joelho. Se sentir a lombar ou a virilha, pare.",
  "cadeira-abdutora": "Movimento controlado. Se doer na frente da bacia (púbis), pare e conte à obstetra.", "abducao-polia": "Uma mão firme no aparelho. Se doer na frente da bacia, pare.",
  "agachamento-banco-halter": "Toque no banco em toda repetição, com alguém ou um apoio por perto.", "agachamento-cadeira": "Pés afastados, mãos à frente ou num apoio. Sente e levante soltando o ar.",
  "abraco-bebe": "Sentada, mãos na barriga. Puxe o ar abrindo as costelas; ao soltar, abrace a barriga devagar. Se aparecer um volume no meio dela, pare e conte à obstetra.",
  "elevacao-assoalho": "Contraia como quem segura o xixi, 3 segundos, e solte por completo. Soltar é tão importante quanto contrair.", "puxada-frontal": "Tronco quase vertical, sem jogar o corpo para trás. Solte o ar ao puxar.",
  "caminhada-fazendeiro": "Halteres leves, passos curtos, caminho livre.", "prancha-lateral-joelhos": "Joelhos no chão, respiração solta. Saia antes de tremer.", "panturrilha-em-pe": "Mãos no apoio o tempo todo."
};
export const designed = (phase: number, wid: string) => (D[phase]?.[wid] || "").split(";").filter(Boolean).map(x => { const [ex, s, rest, pair] = x.trim().split(" "); return { ex, s: s.replace("x", " × ").replace("-", "–"), rest: +rest, pair }; });
const pres = (ex: string, s: string, rest: number): Pres => { const e = getEx(ex), nk = !(e.unit === "kg" || e.unit === "br"), walk = ex === "caminhada-fazendeiro"; return { ex, s, rest, t: HOW[ex] || "", nk, mu: (walk ? "m" : nk ? e.unit : "reps") as any }; };

export interface Change { w: string; title: string; out: string[]; in_: string[]; keep: string[] }
/** Troca só a parte dela no plano. A dele não muda: nem exercício, nem série, nem ordem. */
export function applyPhase(plan: Plan, phase: number): { plan: Plan; changes: Change[] } {
  const p = clone(plan), changes: Change[] = [];
  p.workouts.forEach((w: Workout) => {
    const before = w.items.filter(i => i.ela).map(i => i.ela!.ex), list = designed(phase, w.id);
    // O desenho só vale se o treino ainda se parece com o original; senão, adapta o que estiver lá
    const paired = list.filter(x => x.pair && w.items.some(i => i.ele?.ex === x.pair)).length, own = list.length > 0 && paired >= Math.ceil(list.filter(x => x.pair).length / 2);
    if (own) {
      w.items.forEach(i => delete i.ela); const free = (m?: string, ex?: string) => w.items.find(i => i.ele && !i.ela && (ex ? i.ele.ex === ex : getEx(i.ele.ex).muscle === m)), tail: Item[] = [];
      list.forEach(x => { const o = pres(x.ex, x.s, x.rest), hit = x.pair ? free(undefined, x.pair) || free(getEx(x.ex).muscle) : undefined; if (hit) hit.ela = o; else tail.push({ k: `g${phase}-${slug(x.ex).slice(0, 20)}`, n: getEx(x.ex).name, ela: o }); });
      w.items = [...w.items.filter(i => i.ela || i.ele), ...tail];
    } else {
      const used = new Set(before);
      w.items.forEach(i => { const o = i.ela; if (!o) return; if (!okPreg(getEx(o.ex), phase)) { const alt = substitutes(o.ex, { careful: phase }).find(x => !used.has(x.id)); if (!alt) { delete i.ela; return; } used.add(alt.id); i.ela = { ...pres(alt.id, "3 × 12", 75) }; if (!i.ele) i.n = alt.name; } const q = parseSeries(i.ela!.s), cap = phase >= 4 ? 2 : 3; if (q.n > cap) i.ela!.s = i.ela!.s.replace(/^\d+/, String(cap)); if (i.ela!.rest) i.ela!.rest = Math.max(60, Math.min(90, i.ela!.rest)); });
      w.items = w.items.filter(i => i.ela || i.ele);
    }
    // Nota antiga cita números de exercícios que mudaram
    if (own) w.note = "";
    const after = w.items.filter(i => i.ela).map(i => i.ela!.ex), nm = (l: string[]) => [...new Set(l)].map(x => getEx(x).name);
    changes.push({ w: w.id, title: w.title, out: nm(before.filter(x => !after.includes(x))), in_: nm(after.filter(x => !before.includes(x))), keep: nm(after.filter(x => before.includes(x))) });
  });
  p.gest = true; return { plan: p, changes };
}
export type { Person };
