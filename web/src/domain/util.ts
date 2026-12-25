export type Person = "ela" | "ele";
export const P: Person[] = ["ela", "ele"];
export const other = (p: Person): Person => (p === "ela" ? "ele" : "ela");
export const who = (p: Person) => (p === "ela" ? "Ela" : "Ele");
export const dela = (p: Person) => (p === "ela" ? "dela" : "dele");

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
/** Segunda-feira da semana da data. */
export const weekStart = (s: string) => addDays(s, -((parse(s).getDay() + 6) % 7));
export const ddmm = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const DIAS3 = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const nf1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
export const fmt = (n: number) => nf1.format(n);
export const num = (v: any): number | null => { if (v == null) return null; const x = parseFloat(String(v).trim().replace(",", ".")); return Number.isFinite(x) && x >= 0 ? x : null; };
export const loadText = (kg: number | null | undefined, u?: string) => kg == null ? "sem carga" : u === "br" ? `${fmt(kg)} ${kg === 1 ? "barra" : "barras"}` : `${fmt(kg)} kg`;
export const muText = (mu?: string) => (mu === "s" ? "s" : mu === "m" ? "m" : "reps");
export const clock = (sec: number) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return (h ? h + ":" + pad(m) : m) + ":" + pad(sec % 60); };
export const durText = (sec?: number | null) => { if (!sec) return "–"; const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${pad(m % 60)}`; };
export const restLabel = (s: number) => (s <= 0 ? "sem descanso" : s < 60 ? `${s}s` : s % 60 ? `${Math.floor(s / 60)}min${pad(s % 60)}` : `${s / 60} min`);

export const norm = (s: string) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const slug = (s: string) => norm(s).replace(/ /g, "-").slice(0, 48) || "ex";
export const uid = () => Math.random().toString(36).slice(2, 8);
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export const plural = (n: number, a: string, b: string) => `${fmt(n)} ${n === 1 ? a : b}`;
