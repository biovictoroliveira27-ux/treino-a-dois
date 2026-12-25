import type { Muscle } from "../../domain/exerciseLibrary";
const BACK = new Set(["costas", "posterior", "gluteo", "triceps", "panturrilha"]);
const HI: Record<string, string> = {
  peito: "M17 13.500h6.400v6q-4.200 1.600-6.400-1.500zM31 13.500h-6.400v6q4.200 1.600 6.400-1.500z", costas: "M17 12.500h14l1.200 5-4.200 10h-8l-4.200-10z",
  ombro: "M12 15.500a3.600 3.600 0 0 1 5.500-3.500l-1.500 6zM36 15.500a3.600 3.600 0 0 0-5.500-3.500l1.500 6z", biceps: "M12.500 17l3 1.200-2 6.300-3-.8zM35.500 17l-3 1.200 2 6.300 3-.8z", triceps: "M12.300 16.500l3.400 1.200-2.200 7.200-3.300-.9zM35.700 16.500l-3.400 1.200 2.200 7.200 3.300-.9z",
  core: "M20 20.500h8l-.6 10h-6.800z", quadriceps: "M16.800 33h6.600l-.8 8h-4.600zM31.200 33h-6.600l.8 8h4.600z", posterior: "M17 34.500h6.400l-.8 7h-4.600zM31 34.500h-6.400l.8 7h4.600z", gluteo: "M16.600 28.500h7v6h-7.200zM31.400 28.500h-7v6h7.200z", panturrilha: "M18 41.500h4.500l-.5 5h-3zM30 41.500h-4.500l.5 5h3z"
};
/** Silhueta (frente ou costas) com o grupo muscular principal em destaque. */
export function muscleIcon(m: Muscle, size = 48, cls = "") {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="6 0 36 48" aria-hidden="true"><path fill="var(--text-secondary)" opacity=".38" d="M24 1.500a4 4 0 0 1 4 4c0 2-.8 3.400-2 4.200v1.300l6 1c2.500.4 4 1.800 4.600 4l2.900 12.500-2.700.7-4.300-10-1.200 6.800.9 7-1.600 14.500h-4.400L24.600 35h-1.200l-1.600 12.500h-4.400L15.800 33l.9-7-1.200-6.800-4.300 10-2.700-.7L11.400 16c.6-2.200 2.100-3.600 4.600-4l6-1V9.700c-1.200-.8-2-2.200-2-4.200a4 4 0 0 1 4-4z"/><path fill="${cls ? "currentColor" : "var(--text-primary)"}" d="${HI[m] || HI.core}"/>${BACK.has(m) ? '<path d="M24 12v16" stroke="var(--bg-surface)" stroke-width="1"/>' : ""}</svg>`;
}
