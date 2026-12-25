import { fb, db } from "./firebaseClient";
import { ls } from "./localStore";
import { addDays, today } from "../domain/util";

/*
 Onde a 5.0 grava: couples/{código}/sessions/{id}, com ids "v5~...". 
 - As regras do banco já publicadas liberam só essa coleção; assim nada precisa ser mudado no Firebase.
 - Nenhum documento da 5.0 tem os campos "date" ou "updatedAt" na raiz. A 4.5 lista por "date", então não enxerga estes documentos.
 - Documentos da 4.5 (ids sem "v5") são só lidos, nunca gravados nem apagados.
 v5~a~*  documentos agregados (planos, calendário por mês, histórico por exercício, peso por ano, metas, ao vivo)
 v5~s~*  sessões de treino, com id começando pela data
*/
export const DEL = Symbol("apagar");
type Doc = Record<string, any>;
export const S = { a: {} as Record<string, Doc>, s: {} as Record<string, Doc>, ready: false, readyS: false };
export let couple = "";
let ns = "v5~", unsubs: (() => void)[] = [], pend = { a: 0, s: 0 }, cache = { a: true, s: true }, failed = "", flying = 0;
const subs = new Set<() => void>(); let queued = false;
export const onChange = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export function emit() { if (queued) return; queued = true; setTimeout(() => { queued = false; subs.forEach(f => f()); }, 0); }

export const testMode = () => ns === "v5t~";
export const col = () => db.collection("couples").doc(couple).collection("sessions");
const pathId = () => fb().firestore.FieldPath.documentId();
const rangeQ = (prefix: string, from = "", to = "") => col().where(pathId(), ">=", ns + prefix + from).where(pathId(), "<", ns + prefix + (to || "\uf8ff"));

export type Status = "synced" | "syncing" | "offline" | "error" | "loading";
export function status(): { s: Status; n: number; text: string } {
  const n = Math.max(pend.a + pend.s, flying);
  if (failed) return { s: "error", n, text: failed };
  if (!navigator.onLine) return { s: "offline", n, text: n ? `Offline · ${n} ${n === 1 ? "alteração pendente" : "alterações pendentes"}` : "Offline · tudo guardado no celular" };
  if (!S.ready) return { s: "loading", n, text: "Conectando…" };
  if (n || cache.a) return { s: "syncing", n, text: "Sincronizando…" };
  return { s: "synced", n: 0, text: "Salvo na nuvem" };
}
const human = (e: any) => e?.code === "permission-denied" ? "Sem permissão na nuvem. Saia e entre de novo na conta." : e?.code === "resource-exhausted" ? "Limite gratuito do dia atingido. Os dados ficam no celular e sobem depois." : `Erro na nuvem (${e?.code || "desconhecido"}). Os dados continuam no celular.`;

export function open(code: string, test: boolean) {
  close(); couple = code; ns = test ? "v5t~" : "v5~"; S.a = {}; S.s = {}; S.ready = S.readyS = false; failed = "";
  listen("a", "a~"); listen("s", "s~", addDays(today(), -3));
  emit();
}
function listen(k: "a" | "s", prefix: string, from = "") {
  const cut = (ns + prefix).length;
  unsubs.push(rangeQ(prefix, from).onSnapshot({ includeMetadataChanges: true }, (snap: any) => {
    const next: Record<string, Doc> = {}; let p = 0;
    snap.docs.forEach((d: any) => { next[d.id.slice(cut)] = d.data(); if (d.metadata?.hasPendingWrites) p++; });
    S[k] = next; pend[k] = p; cache[k] = snap.metadata.fromCache; failed = "";
    // Sem internet, a cópia do aparelho vale; com internet, espera a resposta do servidor se a cópia vier vazia
    if (!snap.metadata.fromCache || snap.docs.length || !navigator.onLine) { if (k === "a") S.ready = true; else S.readyS = true; }
    emit();
  }, (e: any) => { failed = human(e); S.ready = S.readyS = true; emit(); }));
}
export function close() { unsubs.forEach(u => u()); unsubs = []; pend = { a: 0, s: 0 }; }
export async function retry() { try { failed = ""; await db.disableNetwork(); await db.enableNetwork(); } catch { } close(); const t = testMode(); const c = couple; S.ready = S.readyS = false; ns = t ? "v5t~" : "v5~"; couple = c; listen("a", "a~"); listen("s", "s~", addDays(today(), -3)); emit(); }

const isObj = (x: any) => x && typeof x === "object" && !Array.isArray(x);
export function merge(t: any, p: any) { Object.keys(p).forEach(k => { const v = p[k]; if (v === DEL) delete t[k]; else if (v === undefined) return; else if (isObj(v) && Object.keys(v).length) { if (!isObj(t[k])) t[k] = {}; else t[k] = { ...t[k] }; merge(t[k], v); } else t[k] = v; }); return t; }
function toFs(p: any): any { if (p === DEL) return fb().firestore.FieldValue.delete(); if (Array.isArray(p)) return p.map(toFs); if (isObj(p)) { const o: any = {}; Object.keys(p).forEach(k => { if (p[k] !== undefined) o[k] = toFs(p[k]); }); return o; } return p; }
/** Num merge, um mapa vazio apagaria o que o outro celular gravou: não é enviado. */
const prune = (p: any): any => { if (!isObj(p)) return p; const o: any = {}; Object.keys(p).forEach(k => { const v = prune(p[k]); if (!(isObj(v) && !Object.keys(v).length)) o[k] = v; }); return o; };
const strip = (p: any): any => { const o = merge({}, p); return o; };

export interface Op { kind: "a" | "s"; id: string; data?: Doc; del?: boolean; replace?: boolean }
/** Grava várias alterações de uma vez: aparece na hora, fica na fila offline e sobe quando houver internet. */
export function write(ops: Op[]): Promise<void> {
  const b = db.batch();
  ops.forEach(o => {
    if (o.data && ("date" in o.data || "updatedAt" in o.data)) throw new Error("campo reservado da 4.5");
    const ref = col().doc(ns + o.kind + "~" + o.id), bag = S[o.kind];
    if (o.del) { delete bag[o.id]; b.delete(ref); }
    else if (o.replace) { bag[o.id] = strip(o.data); b.set(ref, toFs(bag[o.id])); }
    else { const d = prune(o.data); bag[o.id] = merge({ ...(bag[o.id] || {}) }, d); b.set(ref, toFs(d), { merge: true }); }
  });
  flying++; emit();
  return b.commit().then(() => { flying--; emit(); }, (e: any) => { flying--; failed = human(e); emit(); throw e; });
}
export const put = (kind: "a" | "s", id: string, data: Doc) => { write([{ kind, id, data }]).catch(() => { }); };

export async function getSessionDoc(id: string): Promise<Doc | null> {
  if (S.s[id]) return S.s[id];
  const ref = col().doc(ns + "s~" + id);
  try { const d = await ref.get(); return d.exists ? d.data() : null; } catch { try { const d = await ref.get({ source: "cache" }); return d.exists ? d.data() : null; } catch { return null; } }
}
export async function getSessions(from: string, to: string): Promise<Record<string, Doc>> {
  const out: Record<string, Doc> = {}, cut = (ns + "s~").length;
  const snap = await rangeQ("s~", from, to + "~").get(); snap.docs.forEach((d: any) => { out[d.id.slice(cut)] = d.data(); }); return out;
}
export async function getAll(source?: "server"): Promise<Record<string, Doc>> {
  const out: Record<string, Doc> = {}, snap = await rangeQ("").get(source ? { source } : undefined);
  snap.docs.forEach((d: any) => { out[d.id.slice(ns.length)] = d.data(); }); return out;
}
export async function wipeTest() { if (!testMode()) return; const all = Object.keys(await getAll()); for (let i = 0; i < all.length; i += 400) { const b = db.batch(); all.slice(i, i + 400).forEach(id => b.delete(col().doc(ns + id))); await b.commit(); } }

/** Lê os documentos da 4.5 (somente leitura). */
export async function readLegacy(source?: "server", after?: number): Promise<Record<string, Doc>> {
  const out: Record<string, Doc> = {}, q = after != null ? col().where("updatedAt", ">", after) : col().orderBy("date");
  const snap = await q.get(source ? { source } : undefined);
  snap.docs.forEach((d: any) => { if (!d.id.startsWith("v5")) out[d.id] = d.data(); }); return out;
}
/** Cópia que a 4.5 guardava neste aparelho: pode ter séries que ainda não subiram. */
export const localLegacy = (code: string): Record<string, Doc> => ls.json("treinos-v2-" + code, {});
if (typeof window !== "undefined") ["online", "offline"].forEach(e => window.addEventListener(e, () => emit()));
