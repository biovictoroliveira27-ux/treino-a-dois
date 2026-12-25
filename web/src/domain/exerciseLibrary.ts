import { norm, slug } from "./util";
import { RAW2, TIPS } from "./library2";
import { RAW3 } from "./library3";

export type Muscle = "peito" | "costas" | "quadriceps" | "posterior" | "gluteo" | "ombro" | "biceps" | "triceps" | "core" | "panturrilha";
export const MUSCLES: Record<Muscle, string> = { peito: "Peito", costas: "Costas", quadriceps: "Quadríceps", posterior: "Posterior de coxa", gluteo: "Glúteo", ombro: "Ombro", biceps: "Bíceps", triceps: "Tríceps", core: "Core", panturrilha: "Panturrilha" };
export interface Exercise {
  id: string; name: string; muscle: Muscle; sec: string; equip: string;
  /** padrão de movimento, usado para achar substitutos equivalentes */ pat: string;
  /** kg, br (barras da polia) ou medida sem carga: reps, s, m */ unit: "kg" | "br" | "reps" | "s" | "m";
  /** evitar na gestação sem liberação da obstetra (barriga para baixo, deitada reta, flexão de tronco, impacto ou equilíbrio) */ avoid?: boolean;
  /** última fase da gestação em que ainda é sugerido (1 a 5); sem valor, todas */ until?: number;
  custom?: boolean;
  /** exercício do banco alterado pelo casal */ edited?: boolean;
  hidden?: boolean;
  /** link próprio; sem ele, abre a busca no YouTube */ video?: string;
  tip?: string;
}

// id | nome | grupo | secundário | equipamento | padrão | unidade | ! = não sugerir na gestação
const RAW = `
supino-reto-barra|Supino reto com barra|peito|Tríceps, ombro|Barra|supino|kg|!
supino-reto-halteres|Supino reto com halteres|peito|Tríceps, ombro|Halteres|supino|kg|!
supino-maquina|Supino na máquina sentada (chest press)|peito|Tríceps, ombro|Máquina|supino|kg|
supino-smith|Supino reto no Smith|peito|Tríceps, ombro|Smith|supino|kg|!
supino-inclinado-halteres|Supino inclinado com halteres|peito|Ombro, tríceps|Halteres|supino-inc|kg|
supino-inclinado-barra|Supino inclinado com barra|peito|Ombro, tríceps|Barra|supino-inc|kg|
supino-inclinado-maquina|Supino inclinado na máquina ou no Smith|peito|Ombro, tríceps|Máquina|supino-inc|kg|
supino-declinado|Supino declinado|peito|Tríceps|Barra|supino|kg|!
crucifixo-cross|Crucifixo (cross-over ou peck deck)|peito|Ombro|Polia|crucifixo|br|
peck-deck|Voador (peck deck)|peito|Ombro|Máquina|crucifixo|kg|
crucifixo-halteres|Crucifixo com halteres|peito|Ombro|Halteres|crucifixo|kg|!
crucifixo-inclinado|Crucifixo inclinado com halteres|peito|Ombro|Halteres|crucifixo|kg|
cross-baixo|Cross-over com polia baixa|peito|Ombro|Polia|crucifixo|br|
flexao-braco|Flexão de braço no chão|peito|Tríceps, core|Peso do corpo|flexao|reps|!
flexao-inclinada|Flexão de braço inclinada (mãos no banco)|peito|Tríceps, core|Peso do corpo|flexao|reps|
flexao-parede|Flexão de braço na parede ou no espaldar|peito|Tríceps|Peso do corpo|flexao|reps|
paralelas-peito|Paralelas (foco no peito)|peito|Tríceps|Paralelas|flexao|reps|!
pullover-halter|Pullover com halter|peito|Costas|Halteres|crucifixo|kg|!
puxada-frontal|Puxada frontal (pulldown)|costas|Bíceps|Polia|puxada|br|
puxada-triangulo|Puxada com triângulo (pegada neutra)|costas|Bíceps|Polia|puxada|br|
puxada-supinada|Puxada supinada|costas|Bíceps|Polia|puxada|br|
puxada-unilateral|Puxada unilateral na polia|costas|Bíceps|Polia|puxada|br|
barra-fixa|Barra fixa (ou graviton)|costas|Bíceps|Barra fixa|puxada|kg|!
graviton|Barra no graviton|costas|Bíceps|Máquina|puxada|kg|
remada-curvada|Remada curvada com barra|costas|Bíceps, posterior de ombro|Barra|remada|kg|!
remada-baixa|Remada baixa sentada na polia (triângulo)|costas|Bíceps|Polia|remada|br|
remada-maquina|Remada sentada na máquina (pegada neutra)|costas|Bíceps|Máquina|remada|kg|
remada-halteres-apoiada|Remada com halteres e peito apoiado|costas|Bíceps|Halteres|remada|kg|!
remada-unilateral|Remada unilateral com halter (serrote)|costas|Bíceps|Halteres|remada|kg|
remada-cavalinho|Remada cavalinho|costas|Bíceps|Barra|remada|kg|!
remada-articulada|Remada articulada|costas|Bíceps|Máquina|remada|kg|
remada-invertida|Remada invertida na barra|costas|Bíceps|Peso do corpo|remada|reps|!
pullover-polia|Pullover na polia (braços estendidos)|costas|Tríceps|Polia|pullover|br|
encolhimento|Encolhimento com halteres|costas|Trapézio|Halteres|trapezio|kg|
hiperextensao|Extensão lombar no banco romano|costas|Glúteo, posterior|Banco romano|lombar|reps|!
agachamento-livre|Agachamento livre com barra|quadriceps|Glúteo|Barra|agachamento|kg|!
agachamento-goblet|Agachamento goblet (halter junto ao peito)|quadriceps|Glúteo|Halteres|agachamento|kg|
agachamento-hack|Agachamento hack (máquina)|quadriceps|Glúteo|Máquina|agachamento|kg|!
agachamento-smith|Agachamento no Smith|quadriceps|Glúteo|Smith|agachamento|kg|!
agachamento-frontal|Agachamento frontal|quadriceps|Glúteo, core|Barra|agachamento|kg|!
agachamento-sumo-halter|Agachamento sumô com halter|quadriceps|Glúteo, adutores|Halteres|agachamento|kg|
agachamento-cadeira|Agachamento até o banco|quadriceps|Glúteo|Peso do corpo|agachamento|reps|
leg-press-45|Leg press 45°|quadriceps|Glúteo|Máquina|leg|kg|
leg-press-horizontal|Leg press horizontal|quadriceps|Glúteo|Máquina|leg|kg|
cadeira-extensora|Cadeira extensora|quadriceps||Máquina|extensora|kg|
extensora-unilateral|Cadeira extensora unilateral|quadriceps||Máquina|extensora|kg|
afundo-bulgaro|Afundo búlgaro com halteres|quadriceps|Glúteo|Halteres|afundo|kg|!
afundo-estatico|Afundo estático|quadriceps|Glúteo|Halteres|afundo|kg|!
afundo-apoio|Afundo estático segurando num apoio|quadriceps|Glúteo|Peso do corpo|afundo|kg|
passada|Passada (caminhando)|quadriceps|Glúteo|Halteres|afundo|kg|!
step-up|Subida no banco (step-up) com halteres|quadriceps|Glúteo|Halteres|afundo|kg|!
sissy|Agachamento sissy|quadriceps||Peso do corpo|extensora|reps|!
isometria-parede|Cadeirinha na parede (isometria)|quadriceps|Glúteo|Peso do corpo|extensora|s|
stiff-barra|Stiff (terra romeno) com barra|posterior|Glúteo, lombar|Barra|dobradica|kg|!
stiff-halteres|Stiff (terra romeno) com halteres|posterior|Glúteo|Halteres|dobradica|kg|
levantamento-terra|Levantamento terra|posterior|Costas, glúteo|Barra|dobradica|kg|!
terra-sumo|Levantamento terra sumô|posterior|Glúteo|Barra|dobradica|kg|!
bom-dia|Bom dia com barra|posterior|Lombar|Barra|dobradica|kg|!
stiff-unilateral|Stiff unilateral com halter|posterior|Glúteo|Halteres|dobradica|kg|!
mesa-flexora|Mesa flexora|posterior||Máquina|flexora|kg|!
cadeira-flexora|Cadeira flexora (sentada)|posterior||Máquina|flexora|kg|
flexora-em-pe|Flexora em pé unilateral|posterior||Máquina|flexora|kg|
flexora-polia|Flexão de joelho na polia, em pé|posterior||Polia|flexora|br|
flexora-bola|Flexão de joelhos na bola|posterior|Glúteo|Bola|flexora|reps|!
flexao-nordica|Flexão nórdica|posterior||Peso do corpo|flexora|reps|!
gluteo-polia|Glúteo na polia (coice)|gluteo|Posterior|Polia|gluteo-iso|br|
gluteo-maquina|Glúteo na máquina (coice)|gluteo|Posterior|Máquina|gluteo-iso|kg|
elevacao-pelvica|Elevação pélvica (hip thrust)|gluteo|Posterior|Barra|gluteo-forca|kg|!
elevacao-pelvica-maquina|Elevação pélvica na máquina|gluteo|Posterior|Máquina|gluteo-forca|kg|!
ponte-gluteo|Ponte de glúteo no chão|gluteo|Posterior, core|Peso do corpo|gluteo-forca|reps|!
pull-through|Pull-through na polia (glúteo)|gluteo|Posterior|Polia|gluteo-forca|br|
cadeira-abdutora|Cadeira abdutora|gluteo||Máquina|abducao|kg|
abducao-polia|Abdução de quadril na polia|gluteo||Polia|abducao|br|
abducao-elastico|Passo lateral com elástico|gluteo||Elástico|abducao|reps|
concha|Concha (clam shell) com elástico|gluteo||Elástico|abducao|reps|
quatro-apoios|Glúteo em quatro apoios|gluteo|Core|Peso do corpo|gluteo-iso|reps|
cadeira-adutora|Cadeira adutora|quadriceps|Adutores|Máquina|aducao|kg|
desenvolvimento-halteres|Desenvolvimento com halteres, sentado|ombro|Tríceps|Halteres|press|kg|
desenvolvimento-maquina|Desenvolvimento na máquina|ombro|Tríceps|Máquina|press|kg|
desenvolvimento-barra|Desenvolvimento militar com barra|ombro|Tríceps|Barra|press|kg|!
desenvolvimento-arnold|Desenvolvimento Arnold|ombro|Tríceps|Halteres|press|kg|
elevacao-lateral|Elevação lateral com halteres|ombro||Halteres|lateral|kg|
elevacao-lateral-polia|Elevação lateral na polia (unilateral)|ombro||Polia|lateral|br|
elevacao-lateral-maquina|Elevação lateral na máquina|ombro||Máquina|lateral|kg|
elevacao-lateral-sentado|Elevação lateral sentado|ombro||Halteres|lateral|kg|
elevacao-frontal|Elevação frontal com halteres|ombro||Halteres|lateral|kg|
face-pull|Face pull (polia alta, corda)|ombro|Costas|Polia|post-ombro|br|
crucifixo-invertido|Crucifixo invertido (peck deck)|ombro|Costas|Máquina|post-ombro|kg|
crucifixo-invertido-halteres|Crucifixo invertido com halteres|ombro|Costas|Halteres|post-ombro|kg|!
crucifixo-invertido-polia|Crucifixo invertido na polia, em pé|ombro|Costas|Polia|post-ombro|br|
puxar-elastico|Abrir elástico à frente do peito|ombro|Costas|Elástico|post-ombro|reps|
rotacao-externa|Rotação externa com elástico ou polia|ombro||Polia|rotador|br|
remada-alta|Remada alta|ombro|Trapézio|Barra|lateral|kg|
anjo-parede|Anjo na parede|ombro|Costas|Peso do corpo|postura|reps|
rosca-direta-w|Rosca direta (barra W)|biceps|Antebraço|Barra|rosca|kg|
rosca-direta-barra|Rosca direta com barra reta|biceps|Antebraço|Barra|rosca|kg|
rosca-alternada|Rosca alternada com halteres|biceps|Antebraço|Halteres|rosca|kg|
rosca-martelo|Rosca martelo|biceps|Antebraço|Halteres|rosca|kg|
rosca-martelo-corda|Rosca martelo na polia (corda)|biceps|Antebraço|Polia|rosca|br|
rosca-inclinada|Rosca inclinada com halteres|biceps||Halteres|rosca-along|kg|
rosca-scott|Rosca Scott|biceps||Máquina|rosca|kg|
rosca-concentrada|Rosca concentrada|biceps||Halteres|rosca|kg|
rosca-polia|Rosca na polia baixa|biceps||Polia|rosca|br|
rosca-bayesiana|Rosca na polia com braço atrás do corpo|biceps||Polia|rosca-along|br|
rosca-inversa|Rosca inversa|biceps|Antebraço|Barra|rosca|kg|
triceps-corda|Tríceps na polia (corda)|triceps||Polia|triceps|br|
triceps-barra-polia|Tríceps na polia com barra reta|triceps||Polia|triceps|br|
triceps-frances-polia|Tríceps francês na polia (corda acima da cabeça)|triceps||Polia|triceps-along|br|
triceps-frances-halter|Tríceps francês com halter|triceps||Halteres|triceps-along|kg|
triceps-testa|Tríceps testa (barra W)|triceps||Barra|triceps-along|kg|!
triceps-banco|Tríceps no banco (mergulho)|triceps|Peito|Peso do corpo|triceps|reps|!
triceps-maquina|Tríceps na máquina|triceps||Máquina|triceps|kg|
triceps-coice|Tríceps coice com halter|triceps||Halteres|triceps|kg|
triceps-unilateral|Tríceps unilateral na polia|triceps||Polia|triceps|br|
supino-fechado|Supino com pegada fechada|triceps|Peito|Barra|triceps|kg|!
panturrilha-em-pe|Panturrilha em pé|panturrilha||Máquina|panturrilha|kg|
panturrilha-sentado|Panturrilha sentado|panturrilha||Máquina|panturrilha|kg|
panturrilha-leg|Panturrilha no leg press|panturrilha||Máquina|panturrilha|kg|
panturrilha-unilateral|Panturrilha unilateral com halter|panturrilha||Halteres|panturrilha|kg|!
panturrilha-livre|Panturrilha em pé apoiada na parede|panturrilha||Peso do corpo|panturrilha|reps|
pallof|Pallof press (polia ou elástico)|core||Polia|anti-rot|br|
prancha-frontal|Prancha frontal|core||Peso do corpo|prancha|s|!
prancha-inclinada|Prancha inclinada (mãos no banco ou no espaldar)|core||Peso do corpo|prancha|s|
prancha-lateral|Prancha lateral|core||Peso do corpo|prancha|s|!
prancha-lateral-joelhos|Prancha lateral com joelhos apoiados|core||Peso do corpo|prancha|s|
bird-dog|Bird-dog|core|Glúteo|Peso do corpo|estab|reps|
dead-bug|Dead bug|core||Peso do corpo|estab|reps|!
respiracao-diafragmatica|Respiração diafragmática com ativação do abdômen|core||Peso do corpo|estab|reps|
gato-camelo|Gato-camelo|core|Costas|Peso do corpo|estab|reps|
curl-up-mcgill|Curl-up de McGill|core||Peso do corpo|abdominal|reps|!
abdominal-polia|Abdominal na polia|core||Polia|abdominal|br|!
abdominal-infra|Elevação de pernas|core||Peso do corpo|abdominal|reps|!
abdominal-maquina|Abdominal na máquina|core||Máquina|abdominal|kg|!
abdominal-crunch|Abdominal no chão|core||Peso do corpo|abdominal|reps|!
rotacao-polia|Rotação de tronco na polia|core||Polia|anti-rot|br|!
roda-abdominal|Roda abdominal|core||Roda|abdominal|reps|!
caminhada-fazendeiro|Caminhada do fazendeiro|core|Antebraço, trapézio|Halteres|carregar|kg|
mala|Caminhada com um halter só (mala)|core|Antebraço|Halteres|carregar|kg|
`;

const tips: Record<string, string> = {}; TIPS.trim().split("\n").forEach(l => { const i = l.indexOf("|"); tips[l.slice(0, i)] = l.slice(i + 1); });
// Cabem no começo, mas deixam de ser boa ideia conforme a barriga cresce: apoio no peito, tronco reclinado, equilíbrio ou carga pendurada
const UNTIL: Record<string, number> = { "leg-press-45": 1, "leg-unilateral": 1, "leg-pes-baixos": 1, "remada-maquina": 1, "remada-articulada": 1, "crucifixo-invertido": 1, "supino-inclinado-barra": 1, "supino-inclinado-smith": 1, "supino-inclinado-halteres": 2, "crucifixo-inclinado": 2, "afundo-apoio": 2, "stiff-polia": 2, "pull-through": 2, "agachamento-goblet": 2, "agachamento-landmine": 2, "gluteo-maquina": 2, "pullover-polia": 2, "pullover-corda": 2, "pullover-maquina": 2, "panturrilha-leg": 2, "panturrilha-degrau": 2, "graviton": 1, "rosca-scott": 2, "rosca-scott-halter": 2, "abdutora-inclinada": 2, "stiff-halteres": 3, "stiff-elastico": 3, "agachamento-sumo-halter": 3, "agachamento-elastico": 3, "prancha-inclinada": 3, "prancha-lateral-joelhos": 3, "bird-dog": 3, "caminhada-fazendeiro": 3, "mala": 3, "abducao-polia": 3, "kickback-lateral": 3, "adutora-polia": 3, "panturrilha-em-pe": 3, "supino-polia-pe": 3, "flexao-inclinada": 3, "remada-unilateral": 2, "flexora-em-pe": 3, "flexora-polia": 3, "desenvolvimento-landmine": 3, "elevacao-lateral-inclinada": 2, "remada-em-pe-polia": 3, "cross-baixo": 3, "cross-alto": 3, "cross-medio": 3, "crucifixo-cross": 3 };
const flag = (id: string, f: string) => (f === "!" ? { avoid: true } : f || UNTIL[id] ? { until: +f || UNTIL[id] } : {});
export const BASE: Exercise[] = (RAW.trim() + "\n" + RAW2.trim() + "\n" + RAW3.trim()).split("\n").map(l => {
  const [id, name, muscle, sec, equip, pat, unit, av, tip] = l.split("|");
  return { id, name, muscle: muscle as Muscle, sec, equip, pat, unit: unit as any, ...flag(id, av || ""), ...(tip || tips[id] ? { tip: tip || tips[id] } : {}) };
});
/** Pode ser sugerido a ela nesta fase? 0 = fora da gestação. */
export const okPreg = (e: Exercise, phase: number) => { if (!phase) return true; const o = original(e.id); return !(e.avoid || o?.avoid || e.custom) && phase <= (o?.until ?? e.until ?? 9); };

const baseMap = new Map(BASE.map(e => [e.id, e]));
let byId = new Map<string, Exercise>();
let byName = new Map<string, Exercise>();
let all: Exercise[] = [];
/** Documentos do casal: exercícios novos e versões editadas dos que já vêm no app (mesmo id, então o histórico continua). */
export function setCustom(list: Exercise[]) {
  const mine = new Map(list.map(e => [e.id, e]));
  all = [...list.filter(e => !baseMap.has(e.id)), ...BASE.map(b => mine.has(b.id) ? { ...b, ...mine.get(b.id)! } : b)];
  byId = new Map(all.map(e => [e.id, e])); byName = new Map();
  // O nome original continua valendo para importar planos, mesmo depois de renomear
  BASE.forEach(e => byName.set(norm(e.name), byId.get(e.id)!)); all.forEach(e => byName.set(norm(e.name), e));
}
setCustom([]);
export const original = (id: string) => baseMap.get(id);

export const allExercises = () => all.filter(e => !e.hidden);
export const hiddenExercises = () => all.filter(e => e.hidden);
export const getEx = (id: string): Exercise => byId.get(id) || { id, name: id.replace(/-/g, " "), muscle: "core", sec: "", equip: "", pat: "?", unit: "kg", custom: true };
export const hasEx = (id: string) => byId.has(id);
export const findByName = (name: string) => byName.get(norm(name));

// Nome + variação da 4.5 → exercício da biblioteca
const ALIAS: Record<string, string> = {};
const alias = (id: string, ...names: string[]) => names.forEach(n => { ALIAS[norm(n)] = id; });
alias("supino-reto-barra", "Supino reto Com barra", "Supino reto");
alias("supino-inclinado-halteres", "Supino inclinado com halteres (30°)");
alias("supino-reto-halteres", "Supino reto Com halteres");
alias("supino-maquina", "Supino reto Supino na máquina, sentada (chest press)", "Supino na máquina, sentada (chest press)");
alias("desenvolvimento-maquina", "Desenvolvimento de ombros Na máquina, costas apoiadas");
alias("desenvolvimento-halteres", "Desenvolvimento de ombros Halteres, sentado (encosto 80–90°)", "Desenvolvimento de ombros");
alias("agachamento-goblet", "Agachamento Goblet (halter junto ao peito)");
alias("agachamento-livre", "Agachamento Livre com barra", "Agachamento");
alias("afundo-estatico", "Afundo Afundo estático, peso do corpo ou halteres leves", "Afundo");
alias("afundo-apoio", "Afundo Afundo estático segurando num apoio, sem carga ou com halter leve");
alias("afundo-bulgaro", "Afundo Búlgaro com halteres (pé de trás no banco)");
alias("panturrilha-em-pe", "Panturrilha em pé Apoiada na máquina ou na parede");
alias("prancha-inclinada", "Prancha frontal Prancha inclinada, mãos no banco alto ou no espaldar");
alias("prancha-lateral-joelhos", "Prancha lateral Com joelhos apoiados");
alias("remada-halteres-apoiada", "Remada Halteres com peito apoiado no banco inclinado");
alias("remada-baixa", "Remada Remada baixa sentada na polia (triângulo)", "Remada");
alias("remada-curvada", "Remada Curvada com barra");
alias("abdominal-polia", "Abdominal na polia (opcional)");
alias("stiff-halteres", "Levantamento terra romeno (stiff) Com halteres, carga leve a moderada", "Levantamento terra romeno (stiff) Com halteres leves, amplitude curta");
alias("stiff-barra", "Levantamento terra romeno (stiff) Com barra", "Levantamento terra romeno (stiff)", "Stiff");
alias("cadeira-flexora", "Mesa flexora Cadeira flexora (sentada)");
alias("flexao-inclinada", "Empurrar inclinado Flexão de braço inclinada (mãos no banco ou na barra do Smith)");
alias("flexao-parede", "Empurrar inclinado Flexão de braço na parede ou no espaldar");
alias("supino-inclinado-maquina", "Empurrar inclinado Supino inclinado na máquina ou no Smith");
alias("triceps-barra-polia", "Tríceps Polia com barra reta, em pé");
alias("triceps-frances-polia", "Tríceps Francês na polia (corda acima da cabeça)");
alias("caminhada-fazendeiro", "Caminhada do fazendeiro Halteres leves a moderados");
alias("puxada-triangulo", "Puxada vertical Puxada com triângulo (pegada neutra)");
alias("barra-fixa", "Puxada vertical Barra fixa (ou graviton)", "Barra fixa");
alias("step-up", "Quadríceps Subida no banco (step-up) com halteres");
alias("agachamento-sumo-halter", "Quadríceps Agachamento sumô com halter");
alias("agachamento-hack", "Quadríceps Agachamento hack (máquina)");

/** Encontra o exercício pelo nome (e variação) usados na 4.5. Sem correspondência, cria um personalizado: nada é descartado. */
export function resolveLegacy(name: string, variation = ""): { ex: Exercise; created: boolean } {
  const full = `${name} ${variation}`.trim();
  const id = ALIAS[norm(full)];
  if (id) return { ex: getEx(id), created: false };
  if (variation && byName.get(norm(variation))) return { ex: byName.get(norm(variation))!, created: false };
  if (byName.get(norm(full))) return { ex: byName.get(norm(full))!, created: false };
  if (!variation) { const a = ALIAS[norm(name)]; if (a) return { ex: getEx(a), created: false }; }
  const label = variation ? `${name} (${variation})` : name;
  const cid = "c-" + slug(full);
  if (byId.has(cid)) return { ex: byId.get(cid)!, created: false };
  return { ex: { id: cid, name: label, muscle: guessMuscle(full), sec: "", equip: "", pat: "?", unit: "kg", custom: true }, created: true };
}

export function guessMuscle(name: string): Muscle {
  const n = " " + norm(name) + " ";
  const t: [RegExp, Muscle][] = [
    [/triceps|frances|testa|mergulho/, "triceps"], [/biceps|rosca/, "biceps"], [/panturrilha/, "panturrilha"],
    [/gluteo|pelvica|abdu|hip thrust/, "gluteo"], [/stiff|flexora|terra|posterior de coxa/, "posterior"],
    [/face pull|ombro|desenvolvimento|elevacao (lateral|frontal)|invertido/, "ombro"], [/supino|crucifixo|peito|flexao|voador/, "peito"],
    [/remada|puxada|barra fixa|pullover|costas|pulldown/, "costas"], [/agach|leg|extensora|afundo|passada|quadriceps|hack/, "quadriceps"]];
  return (t.find(([r]) => r.test(n)) || [null, "core"])[1] as Muscle;
}

export const EQUIPS = ["Máquina", "Halteres", "Barra", "Polia", "Smith", "Elástico", "Peso do corpo", "Kettlebell", "Barra fixa", "Fita", "Bola", "Anilha"];
export const REGIONS: Record<string, Muscle[]> = { Superiores: ["peito", "costas", "ombro", "biceps", "triceps"], Inferiores: ["quadriceps", "posterior", "gluteo", "panturrilha"], Centro: ["core"] };
export function search(q: string, muscle?: string, equip?: string) {
  const words = norm(q).split(" ").filter(Boolean);
  return allExercises().filter(e => (!muscle || e.muscle === muscle) && (!equip || e.equip === equip) && words.every(w => norm(`${e.name} ${MUSCLES[e.muscle]} ${e.equip}`).includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

/** 3 a 5 substitutos: primeiro o mesmo padrão de movimento, depois o mesmo músculo. */
export function substitutes(id: string, opts: { careful?: number | boolean } = {}): Exercise[] {
  const e = getEx(id), loaded = (x: Exercise) => x.unit === "kg" || x.unit === "br";
  const ph = +(opts.careful || 0), ok = allExercises().filter(x => x.id !== id && x.muscle === e.muscle && okPreg(x, ph));
  const score = (x: Exercise) => (x.pat === e.pat ? 4 : 0) + (loaded(x) === loaded(e) ? 1 : 0) + (x.equip !== e.equip ? 0.5 : 0);
  return ok.sort((a, b) => score(b) - score(a)).slice(0, 5);
}
export const videoFor = (e: Exercise) => (/^https:\/\//.test(e.video || "") ? e.video! : videoUrl(e.name));
export const videoUrl = (name: string) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim() + " execução");
