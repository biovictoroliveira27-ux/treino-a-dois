/** Preferências e estado deste aparelho. O histórico completo fica na cópia offline do Firestore (IndexedDB). */
export const ls = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { } },
  del(k: string) { try { localStorage.removeItem(k); } catch { } },
  json<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  put(k: string, v: any) { this.set(k, JSON.stringify(v)); }
};
export interface Prefs { theme: "sistema" | "claro" | "escuro"; autoRest: boolean; sound: boolean; vibrate: boolean; push: { ela: boolean; ele: boolean } | null }
const D: Prefs = { theme: "sistema", autoRest: true, sound: true, vibrate: true, push: null };
export const prefs = { get: (): Prefs => ({ ...D, ...ls.json("v5-prefs", {}) }), set(p: Partial<Prefs>) { ls.put("v5-prefs", { ...this.get(), ...p }); } };
