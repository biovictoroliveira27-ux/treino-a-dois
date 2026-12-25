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
export function shareImage(dataUrl: string, text: string) { if (has("shareImage")) call("shareImage", dataUrl.split(",")[1], text); else { const a = document.createElement("a"); a.href = dataUrl; a.download = "spotter.png"; a.click(); } }
