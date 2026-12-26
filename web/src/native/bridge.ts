/** Ponte com a camada Android (MainActivity.Bridge). No navegador, usa o que houver. */
const A = (): any => (window as any).AndroidApp;
export const native = () => !!A();
export function call(fn: string, ...args: any[]) { try { const a = A(); if (a && typeof a[fn] === "function") return a[fn](...args); } catch (e) { console.warn(fn, e); } return undefined; }
const has = (fn: string) => { const a = A(); return !!a && typeof a[fn] === "function"; };

export function saveFile(name: string, mime: string, text: string): Promise<boolean> {
  return new Promise(res => {
    if (has("saveFile")) { (window as any).onFileSaved = (r: string) => res(r === "ok"); call("saveFile", name, mime, text); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click(); res(true);
  });
}
export function openFile(): Promise<string | null> {
  return new Promise(res => {
    if (has("openFile")) { (window as any).onFileOpened = (t: string) => res(t || null); call("openFile"); return; }
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => res(i.files?.[0] ? await i.files[0].text() : null); i.click();
  });
}
export function shareText(text: string) { if (has("shareText")) call("shareText", text); else if ((navigator as any).share) (navigator as any).share({ text }).catch(() => {}); else navigator.clipboard?.writeText(text); }
const raw = (u: string) => u.slice(u.indexOf(",") + 1);
const down = (u: string) => { const a = document.createElement("a"); a.href = u; a.download = "spotter.jpg"; a.click(); };
/** Abre o Instagram (que pergunta Story, Feed ou mensagem) ou a lista de apps do Android. */
export function shareTo(dataUrl: string, target: "instagram" | "any"): Promise<string> { return new Promise(res => { if (!has("shareTo")) { down(dataUrl); return res("ok"); } (window as any).onShared = res; call("shareTo", raw(dataUrl), target); }); }
export function saveImage(dataUrl: string): Promise<boolean> { return new Promise(res => { if (!has("saveImage")) { down(dataUrl); return res(true); } (window as any).onImageSaved = (r: string) => res(r === "ok"); call("saveImage", raw(dataUrl)); }); }
export function pickImage(): Promise<string | null> { return new Promise(res => { if (has("pickImage")) { (window as any).onImagePicked = (b: string) => res(b ? "data:image/jpeg;base64," + b : null); call("pickImage"); return; } const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = () => { const f = i.files?.[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(f); }; i.click(); }); }
