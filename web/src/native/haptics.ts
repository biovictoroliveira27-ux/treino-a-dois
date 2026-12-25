import { call, native } from "./bridge";
import { prefs } from "../data/localStore";
const PAT: Record<string, number[]> = { light: [25], double: [40, 90, 60], strong: [350, 150, 350] };
/** light = série concluída · double = recorde · strong = fim do descanso */
export function haptic(kind: "light" | "double" | "strong") { if (!prefs.get().vibrate) return; if (native()) call("haptic", kind); else try { navigator.vibrate?.(PAT[kind]); } catch { } }
let ac: any = null;
export function unlockAudio() { try { ac = ac || new ((window as any).AudioContext || (window as any).webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch { } }
export function beep() {
  if (!prefs.get().sound || !ac) return;
  try { [0, 0.22, 0.44].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = i === 2 ? 1175 : 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.18); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.2); }); } catch { }
}
