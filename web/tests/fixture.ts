import { legacyDefault } from "../src/domain/plan";
import { addDays } from "../src/domain/util";
/** Dados fictícios no formato da 4.5: 10 semanas, kg e barras, série desmarcada, exercício trocado, exercício inventado e exercício órfão. */
export function legacy() {
  const docs: any = {}, days = legacyDefault(); days.find(d => d.id === "sex").ex[3].since = "2026-11-20";
  days.find(d => d.id === "sab").ex.push({ n: "Exercício inventado do casal", k: "inventado", ele: { s: "3 × 10", d: "desc. 60s", t: "", rs: 60, nk: false } });
  docs.plan = { type: "plan", date: "9999-12-31", days, updatedAt: 5, gest: true };
  docs.notes = { type: "notes", date: "9999-12-30", items: { "qui|0|ele": "banco 4", "sex|3|ela": "pino 6", "seg|3|ela": "encosto 2", "sab|0|ele": "" }, updatedAt: 6 };
  const base: any = { qui: "2026-10-08", sex: "2026-10-09", sab: "2026-10-10", dom: "2026-10-11", seg: "2026-10-12" };
  let n = 100;
  for (const day of Object.keys(base)) for (let w = 0; w < 10; w++) for (const p of ["ela", "ele"]) {
    if ((w + (p === "ela" ? 1 : 0)) % 4 === 3) continue;
    const date = addDays(base[day], w * 7), d = days.find(x => x.id === day)!, sets: any = {}, units: any = {};
    d.ex.forEach((e: any, i: number) => { if (!e[p]) return; const u = i % 3 === 0 ? "br" : "kg"; if (i % 3 === 0) units[e.k] = "br"; sets[e.k] = { 0: { kg: e[p].nk ? null : 10 + i + Math.floor(w / 2) + 0.5, r: 10, ok: true, u }, 1: { kg: e[p].nk ? null : 10 + i, r: 9 + (w % 3), ok: true, u, at: n }, 2: { kg: 3, r: 2, ok: false } }; });
    if (day === "sab" && p === "ela" && w < 4) sets["6"] = { 0: { kg: null, r: 6, ok: true } };
    if (day === "dom" && w === 1) sets["zumbi"] = { 0: { kg: 7, r: 7, ok: true } };
    const st = Date.parse(date + "T21:00:00Z");
    docs[`${date}_${day}_${p}`] = { date, day, person: p, sets, units, startedAt: st, finishedAt: st + 3e6 + (p === "ela" ? 6e4 : 0), updatedAt: n++ };
  }
  docs["2026-12-24_qui_ela"] = { date: "2026-12-24", day: "qui", person: "ela", sets: { 0: { 0: { kg: 5, r: 5, ok: false } } }, updatedAt: n++ };
  for (let i = 0; i < 6; i++) for (const p of ["ela", "ele"]) docs[`peso_${addDays("2026-12-01", i * 7)}_${p}`] = { type: "peso", date: addDays("2026-12-01", i * 7), person: p, kg: 70 + i / 10, updatedAt: n++ };
  return docs;
}
