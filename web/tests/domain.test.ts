import { describe, it, expect } from "vitest";
import { BASE, resolveLegacy, substitutes, getEx } from "../src/domain/exerciseLibrary";
import { legacyDefault, legacyWorkout, defaultPlan, exportPlan, parsePlan } from "../src/domain/plan";
import { suggest, isPR, allPRs, e1rm, movingAvg, unpack, packSets, bestBefore } from "../src/domain/progression";
import { convert, buildIndexes, totalsV4, totalsV5, same } from "../src/domain/migration_v4_v5";
import { streak, dayMark, range, GOAL0, weekMet, perfectMonth } from "../src/domain/calendar";
import { nextWorkout, lastDone } from "../src/domain/schedule";
import { derive } from "../src/domain/session";
import { weekStart, addDays } from "../src/domain/util";
import { legacy } from "./fixture";

describe("biblioteca", () => {
  it("tem mais de 500 exercícios, sem id repetido", () => { expect(BASE.length).toBeGreaterThanOrEqual(500); expect(new Set(BASE.map(e => e.id)).size).toBe(BASE.length); });
  it("todo exercício do plano da 4.5 existe na biblioteca", () => { const neu: string[] = []; legacyDefault().forEach(d => legacyWorkout(d, e => neu.push(e.name))); expect(neu).toEqual([]); });
  it("sempre oferece 3 a 5 substitutos do mesmo músculo", () => BASE.forEach(e => { const s = substitutes(e.id); expect(s.length, e.id).toBeGreaterThanOrEqual(3); expect(s.every(x => x.muscle === e.muscle)).toBe(true); }));
  it("na gestação não sugere exercícios a evitar", () => BASE.forEach(e => expect(substitutes(e.id, { careful: 5 }).some(x => x.avoid || (x.until || 9) < 5), e.id).toBe(false)));
  it("nome desconhecido vira exercício personalizado", () => { const r = resolveLegacy("Coisa Nova", "com fita"); expect(r.created).toBe(true); expect(r.ex.name).toBe("Coisa Nova (com fita)"); });
});
describe("progressão", () => {
  const h = { a: { d: "2026-01-01", u: "kg", s: "20x12|20x12" }, b: { d: "2026-01-08", u: "kg", s: "22x10" }, c: { d: "2026-01-15", u: "br", s: "30x10" }, z: { d: "2026-01-22", u: "kg", s: "22x12" } };
  it("sugere subir só com o topo da faixa em todas as séries", () => { expect(suggest({ u: "kg", sets: unpack("24x12|24x12|24x12") }, 3, 12)).toEqual({ kg: 26, inc: 2 }); expect(suggest({ u: "kg", sets: unpack("24x12|24x11|24x12") }, 3, 12)).toBeNull(); expect(suggest({ u: "kg", sets: unpack("24x12") }, 3, 12)).toBeNull(); expect(suggest({ u: "br", sets: unpack("6x12|6x12") }, 2, 12)!.kg).toBe(7); });
  it("recorde compara só a mesma unidade e exige registro anterior", () => { expect(allPRs(h).map(x => x.id)).toEqual(["b"]); expect(isPR(h, 23, "kg")).toBe(true); expect(isPR(h, 22, "kg")).toBe(false); expect(isPR({}, 50, "kg")).toBe(false); expect(bestBefore(h, "kg", "b", "2026-01-08")).toBe(20); });
  it("Epley, decimais e média de 7 dias", () => { expect(e1rm(30, 10)).toBe(40); expect(unpack(packSets([{ kg: 12.5, r: 8, ok: true }, { kg: null, r: 30, ok: true }]))).toEqual([{ kg: 12.5, r: 8 }, { kg: null, r: 30 }]); expect(movingAvg([{ d: "2026-01-01", v: 70 }, { d: "2026-01-07", v: 72 }, { d: "2026-01-08", v: 74 }]).map(x => x.v)).toEqual([70, 71, 73]); });
});
describe("migração 4.5 → 5.0", () => {
  const docs = legacy(), frozen = JSON.stringify(docs), m = convert(docs), idx = buildIndexes(m.sessions);
  it("os totais batem 100%", () => { const a = totalsV4(docs), b = totalsV5(m.sessions, m.weights, a.notas); expect(a.series.ela).toBeGreaterThan(300); expect(a.recordes.ele).toBeGreaterThan(20); expect(a.pesagens.ela).toBe(6); expect(b).toEqual(a); });
  it("não altera os dados antigos e é repetível", () => { expect(JSON.stringify(docs)).toBe(frozen); const again = convert(docs); buildIndexes(again.sessions); expect(JSON.stringify(again)).toBe(JSON.stringify(m)); });
  it("percebe quando falta uma série", () => { const c = convert(docs); const s = Object.values(c.sessions)[0], p = s.sets.ela ? "ela" : "ele"; const k = Object.keys(s.sets[p]!)[0]; delete s.sets[p]![k].s["0"]; expect(same(totalsV4(docs), totalsV5(c.sessions, c.weights, 3))).toBe(false); });
  it("junta o mesmo exercício de dias diferentes", () => { const days = new Set(Object.values(idx.stats["ela~cadeira-extensora"]).map(e => e.w)); expect([...days].sort()).toEqual(["seg", "sex"]); });
  it("guarda exercício inventado, órfão e o trocado", () => { expect(m.customs.map(c => c.name)).toEqual(expect.arrayContaining(["Exercício inventado do casal", "Exercício antigo dom zumbi"])); expect(idx.stats["ela~curl-up-mcgill"]).toBeTruthy(); });
  it("une Ela e Ele no mesmo dia, com duração", () => { const s = m.sessions["2026-10-08_qui"]; expect(s.who).toEqual({ ela: true, ele: true }); expect(s.dur).toBe(3060); });
  it("treino sem série concluída fica guardado, mas fora do calendário", () => { expect(m.sessions["2026-12-24_qui"]).toBeTruthy(); expect(idx.cal["2026-12-24"]).toBeUndefined(); });
  it("junta anotações do mesmo exercício", () => { expect(m.notes["ela~cadeira-extensora"]).toBe("pino 6 / encosto 2"); expect(m.notes["ele~supino-reto-barra"]).toBe("banco 4"); });
  it("documentos da 5.0 não têm campos que a 4.5 enxerga", () => Object.values(m.sessions).forEach(s => { expect("date" in s).toBe(false); expect("updatedAt" in s).toBe(false); }));
});
describe("sequência e calendário", () => {
  const plan = { ...defaultPlan(), active: true }, e = (w: string, ela = true, ele = true, kind: any = "treino") => ({ w, c: w.toUpperCase(), n: w, kind, src: "x", who: { ela, ele }, at: 1 });
  const cal: any = { "2026-12-14": { a: e("qui") }, "2026-12-16": { b: e("sex", true, false) }, "2026-12-17": { c: e("cardio", true, true, "cardio") } };
  it("fila segue o último feito, sem depender do dia da semana", () => { expect(nextWorkout(plan, {}, "2026-12-25")!.id).toBe("qui"); expect(nextWorkout(plan, cal, "2026-12-25")!.id).toBe("sab"); expect(nextWorkout(plan, cal, "2026-12-25", "ele")!.id).toBe("sex"); expect(lastDone(plan, cal)!.date).toBe("2026-12-16"); expect(nextWorkout(plan, { "2026-12-20": { a: e("seg") } }, "2026-12-25")!.id).toBe("qui"); });
  it("dias fixos", () => { const f: any = { ...plan, mode: "fixed" }; expect(nextWorkout(f, {}, "2026-12-25")!.id).toBe("sex"); expect(nextWorkout(f, {}, "2026-12-23")).toBeNull(); });
  it("marcas do dia e filtro", () => { expect(dayMark(cal, "2026-12-14", "casal")).toMatchObject({ ela: true, ele: true, code: "QUI" }); expect(dayMark(cal, "2026-12-16", "ele").any).toBe(false); expect(dayMark(cal, "2026-12-17", "casal")).toMatchObject({ extra: true, ela: false }); });
  it("resumo do mês", () => { const r = range(cal, "2026-12-01", "2026-12-31"); expect([r.ela, r.ele, r.together, r.sessions]).toEqual([3, 2, 2, 3]); expect(r.by.qui.count).toBe(1); });
  it("semana começa na segunda", () => { expect(weekStart("2026-12-27")).toBe("2026-12-21"); expect(weekStart("2026-12-21")).toBe("2026-12-21"); });
  it("sequência de semanas: descanso não quebra, falta quebra, atual não quebra", () => {
    const c: any = {}, g = { ...GOAL0, ela: 1, ele: 1 }; ["2026-11-23", "2026-11-30", "2026-12-14"].forEach(d => { c[d] = { a: e("qui") }; });
    expect(streak(c, g, "2026-12-22")).toEqual({ cur: 1, best: 2 }); expect(streak(c, { ...g, rest: { "2026-12-07": true } }, "2026-12-22")).toEqual({ cur: 3, best: 3 }); expect(weekMet(c, "2026-12-07", g)).toBe(false); expect(perfectMonth(c, { ...g, rest: { "2026-12-07": true } }, "2026-12", "2026-12-30")).toBe(false);
  });
  it("sessão editada troca o histórico e não conta contra si mesma", () => { const s: any = { id: "x", dt: "2026-02-01", w: "qui", c: "A", n: "A", kind: "treino", src: "active", who: {}, sets: { ele: { "0": { ex: "leg-press-45", u: "kg", s: { 0: { kg: 100, r: 10, ok: true } } } } } }; const h: any = { x: { d: "2026-02-01", u: "kg", s: "90x10" }, y: { d: "2026-01-01", u: "kg", s: "95x10" } }; expect(derive(s, () => h).prs.ele).toEqual([{ ex: "leg-press-45", kg: 100, prev: 95, u: "kg" }]); });
  it("addDays atravessa o ano", () => expect(addDays("2026-12-31", 1)).toBe("2027-01-01"));
});
describe("importar e exportar plano", () => {
  it("ida e volta mantém exercícios, séries e descanso", () => { const a = defaultPlan(), { plan: b, created } = parsePlan("olha:\n" + exportPlan(a) + "\nfim"); expect(created).toEqual([]); expect(b.gest).toBe(true); expect(b.workouts.map(w => w.items.map(i => [i.n, i.ela?.ex, i.ele?.ex, i.ela?.s, i.ele?.rest, i.ela?.mu, i.ele?.nk]))).toEqual(a.workouts.map(w => w.items.map(i => [i.n, i.ela?.ex, i.ele?.ex, i.ela?.s, i.ele?.rest, i.ela?.mu, i.ele?.nk]))); });
  it("aceita o código da 4.5", () => { const { plan } = parsePlan(JSON.stringify({ app: "treino-a-dois", versao: 1, days: legacyDefault() })); expect(plan.workouts[0].code).toBe("A"); expect(getEx(plan.workouts[0].items[0].ele!.ex).name).toBe("Supino reto com barra"); });
  it("explica o erro", () => { expect(() => parsePlan("nada")).toThrow(/incompleto/); expect(() => parsePlan('{"treinos":[{"titulo":"X","exercicios":[{"nome":"Y","ela":{"series":"abc"}}]}]}')).toThrow(/3 × 12/); });
});
import { BANK, PROGRAMS, toWorkout, minutes, tpl, GROUPS } from "../src/domain/workoutBank";
import { setCustom, search, original, videoFor, hasEx, findByName } from "../src/domain/exerciseLibrary";
describe("bancos", () => {
  it("todo treino pronto usa exercícios que existem e séries válidas", () => BANK.forEach(t => { expect(GROUPS[t.group], t.id).toBeTruthy(); expect(t.items.length, t.id).toBeGreaterThan(3); t.items.forEach(i => { expect(hasEx(i.ex), `${t.id}: ${i.ex}`).toBe(true); expect(i.s).toMatch(/^\d+ × \d+/); expect(i.rest).toBeGreaterThan(0); }); expect(new Set(t.items.map(i => i.ex)).size).toBe(t.items.length); }));
  it("ids e códigos únicos; programas completos", () => { expect(new Set(BANK.map(b => b.id)).size).toBe(BANK.length); expect(new Set(BANK.map(b => b.code)).size).toBe(BANK.length); PROGRAMS.forEach(p => p.list.forEach(i => expect(tpl(i), i).toBeTruthy())); });
  it("todo exercício tem instrução", () => expect(BASE.filter(e => !e.tip).map(e => e.id)).toEqual([]));
  it("versão da gestação nunca traz exercício a evitar, nem repetido", () => BANK.forEach(t => { const { w } = toWorkout(t, { ela: 5 }), ids = w.items.map(i => i.ela?.ex).filter(Boolean) as string[]; ids.forEach(i => expect(getEx(i).avoid, `${t.id} ${i}`).toBeFalsy()); expect(new Set(ids).size, t.id).toBe(ids.length); expect(ids.length, t.id).toBeGreaterThan(1); w.items.forEach(i => { if (i.ela) { expect(i.ela.rest).toBeGreaterThanOrEqual(60); expect(parseInt(i.ela.s)).toBeLessThanOrEqual(3); } if (i.ele) expect(i.ele.ex).toBe(t.items[w.items.indexOf(i)].ex); }); }));
  it("treinos de gestação não têm nada a evitar nem para ele escolher por ela", () => BANK.filter(b => b.group === "gestacao").forEach(b => b.items.forEach(i => expect(getEx(i.ex).avoid, i.ex).toBeFalsy())));
  it("duração plausível", () => BANK.forEach(t => { const m = minutes(toWorkout(t).w); expect(m, t.id).toBeGreaterThanOrEqual(10); expect(m, t.id).toBeLessThanOrEqual(70); }));
  it("editar um exercício do banco mantém o id, e dá para esconder e restaurar", () => {
    setCustom([{ ...original("leg-press-45")!, name: "Leg da nossa academia", video: "https://youtu.be/x", edited: true }, { ...original("sissy")!, hidden: true }]);
    expect(getEx("leg-press-45").name).toBe("Leg da nossa academia"); expect(videoFor(getEx("leg-press-45"))).toBe("https://youtu.be/x"); expect(videoFor(getEx("leg-press-horizontal"))).toContain("youtube.com/results"); expect(findByName("Leg press 45°")!.id).toBe("leg-press-45"); expect(search("sissy").some(e => e.id === "sissy")).toBe(false);
    setCustom([]); expect(getEx("leg-press-45").name).toBe("Leg press 45°"); expect(search("sissy").some(e => e.id === "sissy")).toBe(true);
  });
});
import { PHASES, applyPhase, designed, gestAge, weekStartDate, phaseOf } from "../src/domain/pregnancy";
import { okPreg } from "../src/domain/exerciseLibrary";
import { clone } from "../src/domain/util";
describe("fases da gestação", () => {
  const base = defaultPlan(), IDS = ["qui", "sex", "sab", "dom", "seg"];
  it("nomes de exercício não se repetem no banco", () => { const n = BASE.map(e => e.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()); expect(n.filter((x, i) => n.indexOf(x) !== i)).toEqual([]); });
  it("todo exercício desenhado existe e é permitido na fase", () => [2, 3, 4, 5].forEach(f => IDS.forEach(w => { const l = designed(f, w); expect(l.length, `${f} ${w}`).toBeGreaterThanOrEqual(5); l.forEach(x => { expect(hasEx(x.ex), x.ex).toBe(true); expect(okPreg(getEx(x.ex), f), `fase ${f} ${w}: ${x.ex}`).toBe(true); if (x.pair) expect(hasEx(x.pair), x.pair).toBe(true); }); expect(new Set(l.map(x => x.ex)).size).toBe(l.length); })));
  it("a parte dele não muda em nada", () => [2, 3, 4, 5].forEach(f => { const r = applyPhase(base, f).plan; expect(r.workouts.map(w => w.items.filter(i => i.ele).map(i => [i.k, i.ele]))).toEqual(base.workouts.map(w => w.items.filter(i => i.ele).map(i => [i.k, i.ele]))); }));
  it("ela recebe exatamente o que foi desenhado, na maioria pareado com ele", () => [2, 3, 4, 5].forEach(f => { const r = applyPhase(base, f).plan; r.workouts.forEach(w => { expect(w.items.filter(i => i.ela).map(i => i.ela!.ex).sort()).toEqual(designed(f, w.id).map(x => x.ex).sort()); const both = w.items.filter(i => i.ela && i.ele).length; expect(both, `${f} ${w.id}`).toBeGreaterThanOrEqual(f === 5 ? 2 : 4); }); }));
  it("fases em cadeia: 2, 3, 4 e 5 dão o mesmo que aplicar direto", () => { let p = base; [2, 3, 4, 5].forEach(f => { p = applyPhase(p, f).plan; }); expect(p.workouts.map(w => w.items.filter(i => i.ela).map(i => i.ela!.ex).sort())).toEqual(applyPhase(base, 5).plan.workouts.map(w => w.items.filter(i => i.ela).map(i => i.ela!.ex).sort())); });
  it("plano diferente do original também é adaptado, sem nada proibido", () => PROGRAMS.forEach(pr => { const pl: any = { id: "x", name: "x", active: true, mode: "sequence", workouts: pr.list.map(i => toWorkout(tpl(i)!, {}).w) }; [2, 3, 4, 5].forEach(f => applyPhase(pl, f).plan.workouts.forEach(w => w.items.forEach(i => { if (i.ela) expect(okPreg(getEx(i.ela.ex), f), `${pr.id} ${f} ${i.ela.ex}`).toBe(true); }))); }));
  it("volume cai no fim da gestação", () => { const v = (f: number) => applyPhase(base, f).plan.workouts.reduce((t, w) => t + w.items.reduce((a, i) => a + (i.ela ? parseInt(i.ela.s) : 0), 0), 0); expect(v(2)).toBeGreaterThan(v(3)); expect(v(3)).toBeGreaterThan(v(4)); expect(v(4)).toBeGreaterThan(v(5)); });
  it("aplicar não altera o plano recebido", () => { const c = clone(base); applyPhase(base, 3); expect(base).toEqual(c); });
  it("contas de semana", () => { const r = { d: "2026-11-09", w: 4, dd: 0 }; expect(gestAge(r, "2026-12-25")).toMatchObject({ week: 10, day: 4 }); expect(weekStartDate(r, 13)).toBe("2027-01-11"); expect(weekStartDate(r, 28)).toBe("2027-04-26"); expect(phaseOf(12).n).toBe(1); expect(phaseOf(13).n).toBe(2); expect(phaseOf(27).n).toBe(3); expect(phaseOf(43).n).toBe(5); expect(PHASES.every((p, i) => !i || p.from === PHASES[i - 1].to + 1)).toBe(true); });
});
import { shareData, stem } from "../src/domain/share";
describe("imagem do treino", () => {
  const L = (ex: string, kg: number, r = 10) => ({ ex, u: "kg", s: { 0: { kg, r, ok: true }, 1: { kg, r, ok: true } } }) as any;
  const s: any = { id: "x", dt: "2026-12-26", w: "dom", c: "FB1", n: "Fullbody 1", kind: "treino", src: "active", who: {}, items: [{ k: "0", n: "" }, { k: "1", n: "" }, { k: "2", n: "" }], sets: { ela: { 0: L("supino-maquina", 10), 1: L("cadeira-abdutora", 20) }, ele: { 0: L("supino-reto-barra", 50), 1: L("mesa-flexora", 30), 2: { ...L("rosca-direta-w", 0), s: {} } } }, prs: {} };
  it("full body continua full body e o volume é a soma de peso × repetições", () => { const d = shareData(s, ["ela", "ele"], true); expect(d.title).toBe("Full body 1"); expect(d.vol).toBe(2 * 10 * (10 + 20 + 50 + 30)); expect(shareData(s, ["ela"], true).vol).toBe(600); expect(shareData(s, ["ela"], false).vol).toBe(0); });
  it("mostra o que cada um fez: junta só o que tem nome em comum", () => { const d = shareData(s, ["ela", "ele"], true); expect(d.slabs.map(x => [x.n, x.who.join()])).toEqual([["Supino", "ela,ele"], ["Cadeira abdutora", "ela"], ["Mesa flexora", "ele"]]); expect(Object.keys(d.load)).toContain("peito"); });
  it("empurrar e puxar viram músculo", () => { expect(shareData({ ...s, n: "C · Puxar" }, ["ele"], true).title).toBe("Costas e bíceps"); expect(stem("Leg press 45°", "Cadeira extensora")).toBe(""); });
});
