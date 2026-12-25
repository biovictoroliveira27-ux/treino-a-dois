import { couple, getAll, readLegacy, localLegacy, write, Op } from "./syncEngine";
import { union } from "./migrate";
import { saveFile, openFile } from "../native/bridge";
import { today, P, who } from "../domain/util";
import { getEx } from "../domain/exerciseLibrary";
import { okList, Session } from "../domain/session";

export async function makeBackup() {
  const [v4, v5] = [union(await readLegacy(), localLegacy(couple)), await getAll()];
  return JSON.stringify({ app: "spotter", tipo: "backup", versao: 5, em: new Date().toISOString(), casal: couple, v4, v5 });
}
export const exportJson = async () => saveFile(`spotter-backup-${today()}.json`, "application/json", await makeBackup());
export async function exportCsv() {
  const v5 = await getAll(), q = (x: any) => `"${String(x ?? "").replace(/"/g, '""')}"`, dec = (n: any) => (n == null ? "" : String(n).replace(".", ","));
  const rows = [["data", "treino", "pessoa", "exercicio", "serie", "carga", "unidade", "repeticoes", "medida"].join(";")];
  Object.keys(v5).filter(k => k.startsWith("s~")).sort().forEach(k => { const s = v5[k] as Session; P.forEach(p => Object.values(s.sets?.[p] || {}).forEach(l => okList(l).forEach((x, i) => rows.push([s.dt, q(s.n), who(p), q(getEx(l.ex).name), i + 1, dec(x.kg), l.nk ? "" : l.u === "br" ? "barras" : "kg", dec(x.r), l.mu || "reps"].join(";"))))); });
  return saveFile("spotter-treinos.csv", "text/csv", "\ufeff" + rows.join("\r\n"));
}
export async function pickBackup() {
  const t = await openFile(); if (!t) return null; let j: any; try { j = JSON.parse(t); } catch { throw new Error("Este arquivo não é um backup do Spotter."); }
  if (j.app !== "spotter" || !j.v5 || !Object.keys(j.v5).length) throw new Error("Este arquivo não tem dados da versão 5.0 para restaurar.");
  return j as { em: string; casal: string; v5: Record<string, any> };
}
/** Regrava os documentos do backup. O que foi criado depois e não está no arquivo continua. */
export async function restore(v5: Record<string, any>) {
  const ops: Op[] = Object.keys(v5).filter(k => /^[as]~/.test(k) && !k.includes("live~")).map(k => ({ kind: k[0] as "a" | "s", id: k.slice(2), data: v5[k], replace: true }));
  for (let i = 0; i < ops.length; i += 200) await write(ops.slice(i, i + 200)); return ops.length;
}
