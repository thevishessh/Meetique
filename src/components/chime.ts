"use client";
/**
 * Alert sounds made with Web Audio (no sound file to download).
 * Normal: a bell "ding-dong". Urgent: a rising three-note call, played three times.
 * Browsers only allow sound after the person has tapped the page once, so the first tap unlocks it.
 */
type Ctx = AudioContext;
let ctx: Ctx | null = null;
let lastPlayed = 0;

function getCtx(): Ctx | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** Call once on page load: the first tap or key press anywhere lets sounds play later */
export function unlockSound() {
  if (typeof window === "undefined") return;
  const unlock = () => {
    const c = getCtx();
    if (c && c.state === "suspended") void c.resume();
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

/** One bell note: the main tone plus softer overtones that fade faster, like a real bell */
function bell(c: Ctx, freq: number, start: number, length: number, volume: number) {
  const out = c.createGain();
  out.gain.value = volume;
  out.connect(c.destination);
  const partials: [ratio: number, level: number, decay: number][] = [
    [1, 1, length],
    [2, 0.45, length * 0.6],
    [3, 0.22, length * 0.4],
    [4.2, 0.12, length * 0.25],
  ];
  for (const [ratio, level, decay] of partials) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(level, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    o.connect(g).connect(out);
    o.start(start);
    o.stop(start + decay + 0.05);
  }
}

export function playChime(urgent = false) {
  // Push message and bell poll can both report the same alert: one sound is enough
  if (Date.now() - lastPlayed < 3000) return;
  lastPlayed = Date.now();
  try {
    const c = getCtx();
    if (!c) return;
    if (c.state === "suspended") void c.resume();
    const t = c.currentTime + 0.05;
    if (urgent) {
      // "Rising call": three notes climbing (E5, A5, E6), played three times
      for (let r = 0; r < 3; r++) [659.25, 880, 1318.5].forEach((f, i) => bell(c, f, t + r * 0.75 + i * 0.11, 0.45, 0.38));
    } else {
      // "Classic bell ding-dong": E6 then C6
      bell(c, 1318.5, t, 1.4, 0.22);
      bell(c, 1046.5, t + 0.32, 1.8, 0.22);
    }
  } catch {
    /* sound blocked: the notification itself still shows */
  }
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(urgent ? [400, 150, 400, 150, 400] : [200]);
}
