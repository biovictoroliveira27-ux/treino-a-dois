import { S, col, couple, getAll, localLegacy, readLegacy, write, wipeTest, Op, testMode } from "./syncEngine";
import { convert, buildIndexes, totalsV4, totalsV5, same, Totals, LegacyDocs } from "../domain/migration_v4_v5";
import { Session } from "../domain/session";
import { P, clone } from "../domain/util";
import { sessionsRepo, metaRepo, libRepo, statsRepo } from "./repositories";
import { call } from "../native/bridge";
import { ls } from "./localStore";

/** Junta nuvem e aparelho: vale o registro mais novo de cada documento. */
export function union(cloud: LegacyDocs, local: LegacyDocs): LegacyDocs { const o = { ...cloud }; Object.keys(local || {}).forEach(id => { if (!o[id] || (local[id]?.updatedAt || 0) > (o[id].updatedAt || 0)) o[id] = local[id]; }); return o; }
export const readAllLegacy = async () => union(await readLegacy("server"), localLegacy(couple));
const legacyMax = (d: LegacyDocs) => Math.max(0, ...Object.values(d).map((x: any) => x?.updatedAt || 0));

export function buildOps(docs: LegacyDocs) {
  const m = convert(docs), idx = buildIndexes(m.sessions), ops: Op[] = [];
  m.customs.forEach(e => ops.push({ kind: "a", id: "lib~" + e.id, data: { ...e }, replace: true }));
  ops.push({ kind: "a", id: "plan~" + m.plan.id, data: { ...m.plan, at: Date.now() }, replace: true });
  const months: any = {}; Object.keys(idx.cal).forEach(d => { (months[d.slice(0, 7)] = months[d.slice(0, 7)] || {})[d] = idx.cal[d]; });
  Object.keys(months).forEach(ym => ops.push({ kind: "a", id: "cal~" + ym, data: { days: months[ym] }, replace: true }));
  new Set([...Object.keys(idx.stats), ...Object.keys(m.notes)]).forEach(k => { const i = k.indexOf("~"); ops.push({ kind: "a", id: "stat~" + k, replace: true, data: { p: k.slice(0, i), ex: k.slice(i + 1), ...(idx.stats[k] ? { h: idx.stats[k] } : {}), ...(m.notes[k] ? { note: m.notes[k] } : {}) } }); });
  Object.keys(m.weights).forEach(y => ops.push({ kind: "a", id: "bw~" + y, data: m.weights[y] as any, replace: true }));
  Object.values(m.sessions).forEach(s => ops.push({ kind: "s", id: s.id, data: { ...s, committed: Date.now() } as any, replace: true }));
  return { ops, m };
}
export interface Result { ok: boolean; v4: Totals; v5: Totals }
/** Migra e confere lendo de volta do servidor. Só marca como concluída se todos os totais baterem. */
export async function migrate(step: (t: string) => void): Promise<Result> {
  if (testMode()) { step("Limpando a cópia de teste anterior…"); await wipeTest(); }
  step("Lendo tudo da versão 4.5…");
  const docs = await readAllLegacy(), v4 = totalsV4(docs);
  call("stash", `antes-da-5.0-${Date.now()}.json`, JSON.stringify({ app: "spotter", versao: 4.5, casal: couple, v4: docs }));
  const { ops, m } = buildOps(docs);
  // Antes de a migração ser marcada como concluída não existe treino criado na 5.0: regravar é seguro
  const fresh = ops;
  for (let i = 0; i < fresh.length; i += 200) { step(`Copiando ${Math.min(fresh.length, i + 200)} de ${fresh.length}…`); await write(fresh.slice(i, i + 200)); }
  step("Conferindo os totais…");
  const back = await getAll("server"), ses: Record<string, Session> = {}, w: any = {};
  Object.keys(back).forEach(k => { if (k.startsWith("s~")) ses[k.slice(2)] = back[k] as any; if (k.startsWith("a~bw~")) w[k.slice(5)] = back[k]; });
  const notesOk = Object.keys(m.notes).every(k => (back["a~stat~" + k]?.note || "").includes(m.notes[k]));
  const v5 = totalsV5(ses, w, notesOk ? v4.notas : 0), ok = same(v4, v5);
  if (ok) await write([{ kind: "a", id: "meta~mig", data: { done: true, em: Date.now(), v4, v5, max: legacyMax(docs) }, replace: true }]);
  return { ok, v4, v5 };
}
/** Se o outro celular ainda usa a 4.5, traz o que ele registrou depois da migração. */
export async function importNew() {
  const mig = metaRepo.mig(); if (!mig?.done || !navigator.onLine) return 0;
  const key = `v5-local-${couple}-${testMode() ? "t" : "r"}`;
  let docs = await readLegacy("server", mig.max || 0);
  if (!ls.get(key)) { const loc = localLegacy(couple); if (Object.keys(loc).length) { const cloud = await readLegacy("server"); Object.keys(loc).forEach(id => { if (!id.startsWith("v5") && id !== "plan" && (loc[id]?.updatedAt || 0) > (cloud[id]?.updatedAt || 0)) docs[id] = loc[id]; }); } ls.set(key, "1"); }
  delete docs.plan; if (!Object.keys(docs).length) return 0;
  const planSnap = await col().doc("plan").get(), m = convert({ ...docs, ...(planSnap.exists ? { plan: planSnap.data() } : {}) }, []); libRepo.add(m.customs);
  let n = 0;
  for (const s of Object.values(m.sessions).sort((a, b) => (a.dt < b.dt ? -1 : 1))) {
    const cur = await sessionsRepo.load(s.id), out: Session = cur ? clone(cur) : s; let changed = !cur;
    if (cur) P.forEach(p => { const lg = s.lg?.[p]; if (lg && (cur.lg?.[p]?.ua || 0) < lg.ua) { const mine: any = out.sets[p] || {}; out.sets[p] = cur.src === "v4" ? s.sets[p] : { ...s.sets[p], ...mine }; out.lg = { ...out.lg, [p]: lg }; changed = true; } });
    if (changed) { sessionsRepo.commit(out); n++; }
  }
  const ops: Op[] = Object.keys(m.weights).map(y => ({ kind: "a", id: "bw~" + y, data: m.weights[y] as any }));
  Object.keys(m.notes).forEach(k => { const i = k.indexOf("~"), p = k.slice(0, i) as any, ex = k.slice(i + 1); if (!statsRepo.note(p, ex)) ops.push({ kind: "a", id: "stat~" + k, data: { p, ex, note: m.notes[k] } }); });
  ops.push({ kind: "a", id: "meta~mig", data: { max: Math.max(mig.max || 0, legacyMax(docs)) } });
  await write(ops).catch(() => { }); return n;
}
export { S };
