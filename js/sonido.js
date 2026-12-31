// Sonidos y música hechos con números, sin archivos: sirven para el juego y para el video.
import { TAU, azar } from "./base.js";
export const HZ = 44100;

class Pista {
  constructor(seg) { this.n = Math.ceil(seg * HZ); this.i = new Float32Array(this.n); this.d = new Float32Array(this.n); }
  poner(t, dur, vol, lado, f) { // f(tiempo, muestra) → valor
    const a = Math.floor(t * HZ), n = Math.floor(dur * HZ), l = vol * Math.min(1, 1 - lado), r = vol * Math.min(1, 1 + lado);
    for (let k = 0; k < n; k++) { const j = a + k; if (j < 0) continue; if (j >= this.n) break; const v = f(k / HZ, k); this.i[j] += v * l; this.d[j] += v * r; }
  }
}
const ruido = (s) => { const r = azar(s); return () => r() * 2 - 1; };

// Golpe estilo anime: latigazo seco, doble chasquido, puñetazo grave y cola que retumba.
function palazo(p, t, fuerza, s, tono = 1) {
  const r = ruido(s), q = azar(s + 1); let fase = 0, a1 = 0, a2 = 0, c1 = 0, r1 = 0, r2 = 0;
  p.poner(t, 0.46, 0.9 * fuerza, 0, (u) => { fase += (TAU * (44 + 210 * tono * Math.exp(-u * 24))) / HZ; return Math.tanh(Math.sin(fase) * 2.8 * Math.exp(-u * 8.5)); });
  for (const [d, v] of [[0, 1], [0.026, 0.72]]) p.poner(t + d, 0.09, 0.95 * fuerza * v, d ? 0.2 : -0.2, (u) => { const n = r(); a1 += (n - a1) * 0.62; a2 += (a1 - a2) * 0.16; return Math.tanh((a1 - a2) * 5 * Math.exp(-u * 46)); });
  p.poner(t, 0.2, 0.34 * fuerza, 0, (u) => { c1 += (TAU * (2600 * tono * Math.exp(-u * 20) + 500)) / HZ; return Math.sin(c1) * Math.exp(-u * 32); }); // "¡ziu!"
  p.poner(t + 0.03, 0.6, 0.42 * fuerza, 0, (u) => { const n = r(); r1 += (n - r1) * 0.13; r2 += (r1 - r2) * 0.02; return (r1 - r2) * 2.4 * Math.exp(-u * 6) * Math.min(1, u * 60); });
  for (let k = 0; k < 8; k++) { let h = 0; const d = q.entre(0.03, 0.2); p.poner(t + d, 0.05, 0.3 * fuerza * q.entre(0.4, 1), q.entre(-0.6, 0.6), (u) => { const v = r(); h += (v - h) * 0.45; return (v - h) * Math.exp(-u * 95); }); } // cartón
}
// Palo cortando el aire: sube rapidísimo.
function silbo(p, t) { const r = ruido(9); let b = 0, g = 0; p.poner(t, 0.14, 0.85, 0, (u) => { const k = u / 0.14, c = 0.05 + 0.6 * k * k; b += (r() - b) * c; g += (b - g) * c * 0.5; return (b - g) * 2.2 * k * k * (k > 0.93 ? (1 - k) / 0.07 : 1); }); }
// Último: golpe, un instante de tensión que sube y ¡explosión!
export const ESPERA = 0.34;
function romper(p, t, s) {
  palazo(p, t, 1.1, s, 1.25); let f1 = 0, f2 = 0; p.poner(t + 0.05, ESPERA - 0.06, 0.24, 0, (u) => { const k = u / (ESPERA - 0.06); f1 += (TAU * (420 + 2600 * k * k)) / HZ; f2 += (TAU * (633 + 3910 * k * k)) / HZ; return (Math.sin(f1) + 0.6 * Math.sin(f2)) * (0.25 + 0.75 * k); });
  t += ESPERA; const q = azar(s + 7), r = ruido(s + 3); let b = 0, g = 0, fase = 0;
  p.poner(t, 1.5, 1, 0, (u) => { fase += (TAU * (30 + 130 * Math.exp(-u * 9))) / HZ; return Math.tanh(Math.sin(fase) * 3.2 * Math.exp(-u * 3.1)); });
  p.poner(t, 1.6, 1, 0, (u) => { b += (r() - b) * (0.05 + 0.6 * Math.exp(-u * 7)); g += (b - g) * 0.01; return Math.tanh((b - g) * 4 * Math.exp(-u * 3.4)); });
  palazo(p, t, 0.9, s + 50, 0.8);
  for (let k = 0; k < 52; k++) { const d = q.entre(0.3, 2), f = q.entre(900, 3600), a = q.entre(0.05, 0.16); p.poner(t + d, 0.05, a, q.entre(-0.8, 0.8), (u) => Math.sin(TAU * f * u) * Math.exp(-u * 90)); } // dulces al piso
}
const nota = (m) => 440 * 2 ** ((m - 69) / 12);
const marimba = (p, t, m, v, l = 0) => { const f = nota(m); p.poner(t, 0.42, v, l, (u) => (Math.sin(TAU * f * u) + 0.32 * Math.sin(TAU * f * 3.93 * u) * Math.exp(-u * 26)) * Math.exp(-u * 9) * Math.min(1, u * 500)); };
const bajo = (p, t, m, v) => { const f = nota(m); p.poner(t, 0.36, v, 0, (u) => (Math.sin(TAU * f * u) + 0.35 * Math.sin(TAU * 2 * f * u)) * Math.exp(-u * 5.5) * Math.min(1, u * 300)); };
const trompeta = (p, t, m, dur, v, l) => { const f = nota(m); let fase = 0; p.poner(t, dur + 0.09, v, l, (u) => { fase += (f * (1 + 0.006 * Math.sin(TAU * 5.6 * u) * Math.min(1, u * 4))) / HZ; const e = Math.min(1, u * 45) * (u > dur ? 1 - (u - dur) / 0.09 : 1); let s = 0; for (let k = 1; k < 8; k++) s += Math.sin(TAU * fase * k) * (k < 3 ? 0.6 : 0.9 / k); return s * 0.42 * e; }); };
// Campanitas y cascabeles navideños.
const campana = (p, t, m, v, l = 0) => { const f = nota(m); p.poner(t, 0.9, v, l, (u) => (Math.sin(TAU * f * u) * Math.exp(-u * 4.5) + 0.5 * Math.sin(TAU * f * 2.76 * u) * Math.exp(-u * 11) + 0.22 * Math.sin(TAU * f * 5.4 * u) * Math.exp(-u * 24)) * Math.min(1, u * 900)); };
const cascabel = (p, t, v, s = 1) => { const r = ruido(70 + s); let h = 0; p.poner(t, 0.13, v, 0.3, (u) => { const x = r(); h += (x - h) * 0.35; return ((x - h) * 0.55 + 0.3 * Math.sin(TAU * 5210 * u) + 0.26 * Math.sin(TAU * 6730 * u) + 0.22 * Math.sin(TAU * 8090 * u)) * Math.exp(-u * 30) * Math.min(1, u * 260); }); };
const caja = (p, t, v) => { const r = ruido(33); p.poner(t, 0.12, v, -0.1, (u) => (r() * 0.7 + Math.sin(TAU * 190 * u) * 0.5) * Math.exp(-u * 34)); };
const cohete = (p, t, v, l, s) => { const r = ruido(s), q = azar(s); let b = 0; p.poner(t, 0.8, v, l, (u) => { b += (r() - b) * 0.09; return b * 2.2 * Math.exp(-u * 6.5) + (q() < 0.012 ? r() * 0.5 * Math.exp(-u * 2.6) : 0); }); };

// Dos villancicos tradicionales de dominio público, con arreglo propio. Notas: [tiempo, nota, duración], en tiempos.
const DO = [48, 64, 67, 72], FA = [53, 65, 69, 72], RE = [50, 66, 69, 72], SOL = [55, 62, 67, 71], MI = [52, 64, 68, 71], LAm = [57, 64, 69, 72];
// "Jingle Bells" (J. Pierpont, 1857): un compás de cuatro tiempos por segundo, así cada palazo cae a tiempo.
const JINGLE = [
  [DO, [0, 76, 1], [1, 76, 1], [2, 76, 2]], [DO, [0, 76, 1], [1, 76, 1], [2, 76, 2]], [DO, [0, 76, 1], [1, 79, 1], [2, 72, 1.5], [3.5, 74, 0.5]], [DO, [0, 76, 3.6]],
  [FA, [0, 77, 1], [1, 77, 1], [2, 77, 1.5], [3.5, 77, 0.5]], [DO, [0, 77, 1], [1, 76, 1], [2, 76, 1], [3, 76, 0.5], [3.5, 76, 0.5]], [RE, [0, 76, 1], [1, 74, 1], [2, 74, 1], [3, 76, 1]], [SOL, [0, 74, 2], [2, 79, 2]],
];
// Segunda voz: la nota del acorde que queda justo debajo.
const segunda = (a, m) => { let n = m - 3; while (!a.some((x) => (x - n) % 12 === 0)) n--; return n; };
function jingle(p, t, k) {
  const [a, ...mel] = JINGLE[k % 8], q = 0.25;
  for (const [b, m, l] of mel) { campana(p, t + b * q, m + 12, 0.17, -0.2); trompeta(p, t + b * q, m, l * q * 0.8, 0.1, 0.25); if (l >= 1) trompeta(p, t + b * q, segunda(a, m), l * q * 0.8, 0.055, -0.3); }
  bajo(p, t, a[0] - 12, 0.4); bajo(p, t + 0.5, a[0] - 5, 0.34);
  for (const b of [1, 3]) { for (const m of a.slice(1)) marimba(p, t + b * q, m, 0.085, -0.3); caja(p, t + b * q, 0.17); }
  for (let i = 0; i < 8; i++) cascabel(p, t + i * q * 0.5, i % 2 ? 0.1 : 0.2, i);
}
// "We Wish You a Merry Christmas" (tradicional inglesa), que cierra deseando feliz año nuevo. Compás de tres.
const DESEO = [
  [DO, [0, 72, 1], [1, 72, 0.5], [1.5, 74, 0.5], [2, 72, 0.5], [2.5, 71, 0.5]], [FA, [0, 69, 1], [1, 69, 1], [2, 69, 1]], [RE, [0, 74, 1], [1, 74, 0.5], [1.5, 76, 0.5], [2, 74, 0.5], [2.5, 72, 0.5]], [SOL, [0, 71, 1], [1, 67, 1], [2, 67, 1]],
  [MI, [0, 76, 1], [1, 76, 0.5], [1.5, 77, 0.5], [2, 76, 0.5], [2.5, 74, 0.5]], [LAm, [0, 72, 1], [1, 69, 1], [2, 67, 0.5], [2.5, 67, 0.5]], [FA, [0, 69, 1], [1, 74, 1], [2, 71, 1]], [DO, [0, 72, 2]],
];
function deseo(p, t, q, desde = 0) { // devuelve cuándo cae el acorde final
  const toca = (u, m, l, a = SOL) => { campana(p, u, m + 12, 0.17, -0.2); trompeta(p, u, m, l * q * 0.82, 0.12, 0.25); trompeta(p, u, segunda(a, m), l * q * 0.82, 0.05, -0.3); };
  toca(t - q, 67, 1); cascabel(p, t - q, 0.2);
  DESEO.slice(desde).forEach(([a, ...mel], k) => {
    const u = t + k * 3 * q; mel.forEach(([b, m, l]) => toca(u + b * q, m, l, k + desde === 6 && b === 2 ? SOL : a)); bajo(p, u, a[0] - 12, 0.42);
    if (k + desde === 6) bajo(p, u + 2 * q, 43, 0.38); if (k + desde === 7) return;
    for (const b of [1, 2]) { for (const m of k + desde === 6 && b === 2 ? SOL.slice(1) : a.slice(1)) marimba(p, u + b * q, m, 0.09, -0.3); caja(p, u + b * q, 0.13); }
    for (let i = 0; i < 6; i++) cascabel(p, u + i * q * 0.5, i % 2 ? 0.1 : 0.2, i);
  });
  const f = t + (7 - desde) * 3 * q; // ¡tan, tan!
  for (const m of [72, 76, 79, 84]) { trompeta(p, f, m, 2 * q, 0.06, 0.1); campana(p, f, m + 12, 0.1); }
  for (let i = 0; i < 8; i++) cascabel(p, f + i * q * 0.25, 0.2 - i * 0.015, i);
  bajo(p, f + 2 * q, 43, 0.4); bajo(p, f + 3 * q, 36, 0.5); for (const m of [60, 67, 72, 76, 84]) { trompeta(p, f + 3 * q, m, 0.3, 0.06, 0); campana(p, f + 3 * q, m + 12, 0.11); } caja(p, f + 3 * q, 0.3); cascabel(p, f + 3 * q, 0.3);
  return f;
}

// Cohete chiflador: silbido que sube temblando y truena arriba.
function chiflador(p, t, dur, v, l, s) {
  const r = ruido(s), q = azar(s + 2), f0 = q.entre(900, 1250), f1 = q.entre(3100, 4000); let a = 0, h = 0;
  p.poner(t, dur, v, l, (u) => { const k = u / dur, f = f0 + (f1 - f0) * Math.pow(k, 0.7) + 70 * Math.sin(TAU * 27 * u) * (0.3 + k); a += (TAU * f) / HZ; const n = r(); h += (n - h) * 0.4; return (Math.sin(a) + 0.32 * Math.sin(2 * a) + (n - h) * 0.3) * Math.min(1, u * 14) * (0.55 + 0.45 * k) * (k > 0.94 ? (1 - k) / 0.06 : 1); });
  const e = t + dur + 0.03; let b = 0, fase = 0;
  p.poner(e, 0.7, v * 2.3, l * 0.6, (u) => { fase += (TAU * (48 + 130 * Math.exp(-u * 26))) / HZ; b += (r() - b) * (0.07 + 0.6 * Math.exp(-u * 22)); return Math.tanh((Math.sin(fase) * 1.3 + b * 2.6) * Math.exp(-u * 7.5)); });
  for (let k = 0; k < 16; k++) { let g = 0; p.poner(e + q.entre(0.08, 0.75), 0.03, v * q.entre(0.3, 0.9), q.entre(-0.8, 0.8), (u) => { const n = r(); g += (n - g) * 0.4; return (n - g) * Math.exp(-u * 150); }); }
}
// Segundos después del último palazo: [cuándo sale, cuánto silba, lado].
export const CHIFLADORES = [[0.8, 0.75, -0.6], [1.3, 0.7, 0.6], [2.35, 0.85, 0.1], [3.7, 0.75, -0.5], [4.4, 0.7, 0.5]];
const chifladores = (p, t, hasta = 9) => CHIFLADORES.forEach(([d, dur, l], i) => d + dur < hasta && chiflador(p, t + d, dur, 0.3, l, 700 + i * 31));

// Las doce campanadas del reloj.
function campanadas(p, t, cada = 0.42, v = 0.2) {
  for (let k = 0; k < 12; k++) { const f = 233; p.poner(t + k * cada, 1.5, v, k % 2 ? 0.25 : -0.25, (u) => (Math.sin(TAU * f * u) * Math.exp(-u * 2.2) + 0.7 * Math.sin(TAU * f * 2.01 * u) * Math.exp(-u * 3) + 0.55 * Math.sin(TAU * f * 2.41 * u) * Math.exp(-u * 4) + 0.35 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 7) + 0.2 * Math.sin(TAU * f * 6.3 * u) * Math.exp(-u * 14)) * Math.min(1, u * 700)); }
}

// ——— Las demás canciones. mel: "nota/tiempos" seguidas (r = silencio). Un acorde por compás, o dos si va partido. ———
const SIb = [46, 62, 65, 70], FA7 = [53, 60, 65, 69], DO7 = [48, 60, 64, 70], REm = [50, 62, 65, 69], LA = [45, 60, 64, 69], MI7 = [52, 59, 62, 68], SOLM = [55, 62, 67, 71], RE7 = [50, 60, 66, 69], SOL7 = [43, 59, 62, 65];
// Acordes por su nombre: "C", "Dm", "G7"… → [bajo, y tres o cuatro notas al centro].
const AC = (x) => { const [, l, b, t] = /^([A-G])(b?)(m?7?)$/.exec(x), r = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[l] - (b ? 1 : 0), p = [0, t[0] === "m" ? 3 : 4, 7, ...(t.endsWith("7") ? [10] : [])]; return [36 + ((r + 12) % 12), ...p.map((d) => 60 + ((r + d + 12) % 12)).sort((a, b) => a - b)]; };
const ACS = (t) => t.split(" ").map((x) => (x.includes("-") ? x.split("-").map(AC) : AC(x)));
export const CANCIONES = [
  { id: "dale", grupo: "Mexicanas", nombre: "Dale, dale, dale", dato: "La de romper la piñata, tradicional", ritmo: "vals", voz: "trompetas", q: 0.25, n: 3, alza: 2, tono: AC("C"), palmas: true,
    acordes: ACS("F G7 C C F G7 C C F G7 C C F G7 C C C C C G7 G7 G7 G7 C C C G7 G7 G7 G7 G7 C"),
    mel: "67/.5 64/.5 67/.5 64/.5 69/1 69/1.5 69/.5 71/1 71/1.5 67/.5 72/1 72/2.5 r/.5 67/.5 64/.5 67/.5 64/.5 69/1 69/1.5 69/.5 71/1 71/1.5 67/.5 72/1 72/2.5 r/.5 79/.5 76/.5 79/.5 76/.5 81/1 81/1.5 81/.5 83/1 83/1.5 79/.5 84/1 84/2.5 r/.5 79/.5 76/.5 79/.5 76/.5 81/1 81/1.5 81/.5 83/1 83/1.5 79/.5 84/1 84/2.5 r/.5 r/2 76/1 72/1.5 67/.5 76/1 72/1.5 67/.5 72/1 71/1 69/1 69/1 67/2 67/1 67/.5 67/.5 67/.5 67/.5 77/1 74/1.5 72/.5 71/1 69/1 71/1 74/1 72/2 67/.5 67/.5 67/.5 67/.5 67/.5 67/.5 76/1 72/2 67/.5 67/.5 67/.5 67/.5 67/.5 67/.5 77/1 74/2 67/.5 67/.5 67/.5 67/.5 67/.5 67/.5 77/.5 77/.5 74/.5 74/.5 71/.5 71/.5 69/2 71/1 72/1",
    fin: { q: 0.19, alza: 2, acordes: ACS("F G7 C C F G7"), mel: "67/.5 64/.5 67/.5 64/.5 69/1 69/1.5 69/.5 71/1 71/1.5 67/.5 72/1 72/2.5 r/.5 67/.5 64/.5 67/.5 64/.5 69/1 69/1.5 69/.5 71/1 71/1.5 67/.5 72/2" } },
  { id: "jarabe", grupo: "Mexicanas", nombre: "Jarabe tapatío", dato: "El baile del sombrero, siglo XIX", ritmo: "son", voz: "trompetas", q: 0.155, n: 6, alza: 2, tono: AC("C"),
    acordes: ACS("C C C G7 G7 G7 G7 C C C C G7 G7 G7 G7 C D7 G D7 G D7 G D7 G"),
    mel: "79/1 78/1 79/1 76/1 75/1 76/1 72/1 71/1 72/1 67/3 64/1 65/1 67/1 69/1 71/1 72/1 74/1 76/1 77/1 74/3 77/1 76/1 77/1 74/1 73/1 74/1 71/1 70/1 71/1 67/3 79/1 78/1 79/1 81/1 79/1 77/1 76/1 74/1 72/3 r/1 79/1 78/1 79/1 76/1 75/1 76/1 72/1 71/1 72/1 67/3 64/1 65/1 67/1 69/1 71/1 72/1 74/1 76/1 77/1 74/3 77/1 76/1 77/1 74/1 73/1 74/1 71/1 70/1 71/1 67/3 79/1 78/1 79/1 81/1 79/1 77/1 76/1 74/1 72/3 r/1 74/1 74/1 74/1 69/1 69/1 69/1 72/1 72/1 72/1 71/3 74/1 74/1 74/1 69/1 69/1 69/1 72/1 72/1 71/4 74/1 74/1 74/1 69/1 69/1 69/1 72/1 72/1 72/1 71/3 74/1 74/1 74/1 76/1 74/1 72/1 71/1 69/1 67/3 r/1",
    fin: { q: 0.17, alza: 2, acordes: ACS("G7 G7 G7"), mel: "77/1 76/1 77/1 74/1 73/1 74/1 71/1 70/1 71/1 67/3 79/1 78/1 79/1 81/1 79/1 77/1 76/1 74/1 72/3" } },
  { id: "bamba", grupo: "Mexicanas", nombre: "La bamba", dato: "Son jarocho tradicional", ritmo: "merengue", voz: "guitarra", q: 0.36, n: 4, alza: 3.5, tono: AC("C"),
    acordes: ACS("C-F G7 C-F G7 C-F G7 C-F G7 C-F G7 C-F G7 C-F G7 C-F G7"),
    mel: "77/.5 77/.5 77/.5 77/1 77/.5 76/.5 76/.5 72/1.5 r/2 r/.5 77/.5 77/.5 77/.5 77/1 77/.5 76/.5 76/.5 72/1 72/.5 72/.5 72/1 74/.5 74/.5 71/1 74/.5 77/1 76/.5 74/.5 76/1 72/1 r/2 r/.5 77/.5 77/1 77/.5 77/1 77/.5 76/1 72/.5 72/.5 72/.5 72/1 74/.5 74/.5 71/1 74/.5 77/.5 76/.5 74/.5 76/.5 72/1 r/3 r/4 72/2 69/1.5 71/.5 71/.5 67/1.5 r/2 76/2 72/1.5 74/.5 74/.5 74/1.5 r/2 72/2 69/1.5 71/.5 71/.5",
    fin: { q: 0.32, alza: 3.5, acordes: ACS("C-F G7"), mel: "77/.5 77/1 77/.5 77/1 77/.5 76/1 72/.5 72/.5 72/.5 72/1 74/.5 74/.5 71/1 74/.5 77/.5 76/.5 74/.5 76/.5 72/2" } },
  { id: "mananitas", grupo: "Mexicanas", nombre: "Las mañanitas", dato: "Por si alguien cumple años", ritmo: "vals", voz: "violin", q: 0.42, n: 3, alza: 1, tono: AC("G"),
    acordes: ACS("G D7 G C G D7 D7 G D7 G D7 G C G D7 G"),
    mel: "62/.5 62/.5 67/1.5 67/.5 66/.5 67/.5 69/1.5 66/.5 67/.5 69/.5 71/1.5 67/.5 69/.5 71/.5 72/2 72/.5 72/.5 71/1.5 69/.5 67/.5 66/.5 69/1 67/.5 66/.5 67/.5 69/.5 71/1 72/1 69/1 67/2 71/1 69/1 66/.5 66/.5 67/.5 69/.5 71/1 67/1 71/1 69/1 66/.5 66/.5 67/.5 69/.5 71/2 67/.5 67/.5 72/1.5 72/.5 72/.5 72/.5 71/1 67/.5 66/.5 67/.5 69/.5 71/1 72/1 69/1 67/2",
    fin: { q: 0.37, alza: 1, acordes: ACS("C G D7"), mel: "67/.5 67/.5 72/1.5 72/.5 72/.5 72/.5 71/1 67/.5 66/.5 67/.5 69/.5 71/1 72/1 69/1 67/2" } },
  { id: "cucaracha", grupo: "Mexicanas", nombre: "La cucaracha", dato: "Corrido tradicional", ritmo: "polka", voz: "trompetas", q: 0.25, n: 4, alza: 1.5, tono: AC("F"),
    acordes: ACS("F F F C7 C7 C7 C7 F F F F C7 C7 C7 C7 F"),
    mel: "60/.5 60/.5 60/.5 65/1.5 69/1 60/.5 60/.5 60/.5 65/1.5 69/1.5 r/1 r/.5 65/1 65/.5 64/.5 64/.5 62/.5 62/.5 60/2 r/.5 60/.5 60/.5 60/.5 64/1.5 67/1 60/.5 60/.5 60/.5 64/1.5 67/1.5 r/1 r/.5 72/1 74/.5 72/.5 70/.5 69/.5 67/.5 69/1.5 65/1.5 r/1 r/.5 60/1 60/.5 65/.5 65/.5 69/.5 69/.5 72/1.5 69/2.5 r/.5 72/1 74/.5 72/.5 70/.5 69/.5 72/.5 70/1.5 67/2.5 r/.5 60/1 60/.5 64/.5 64/.5 67/.5 67/.5 70/1.5 67/2.5 r/.5 72/1 74/.5 72/.5 70/.5 69/.5 67/.5 69/1.5 65/1",
    fin: { q: 0.3, alza: 1.5, acordes: ACS("C7 C7"), mel: "60/.5 60/.5 60/.5 64/1.5 67/1.5 r/1 r/.5 72/1 74/.5 72/.5 70/.5 69/.5 67/.5 65/2" } },
  { id: "huapango", grupo: "Mexicanas", nombre: "Huapango tamaulipeco", dato: "Original, con violín huasteco", ritmo: "son", voz: "violin", q: 0.155, n: 6, alza: 0, tono: AC("D"),
    acordes: ACS("D A7 A7 D G D A7 D"),
    mel: "78/2 78/1 81/1 78/1 74/1 76/2 76/1 79/1 76/1 73/1 73/1 76/1 79/1 81/2 79/1 78/3 74/3 83/2 83/1 79/1 78/1 79/1 81/2 81/1 78/1 76/1 78/1 79/1 78/1 76/1 73/1 76/1 73/1 74/3 r/3",
    fin: { q: 0.18, alza: 0, acordes: ACS("G D A7"), mel: "83/1 79/1 83/1 86/2 83/1 81/1 78/1 81/1 86/2 81/1 79/1 78/1 76/1 73/1 76/1 79/1 74/3" } },
  { id: "quebradita", grupo: "Mexicanas", nombre: "Quebradita del patio", dato: "Original, tecnobanda", ritmo: "banda", voz: "clarinete", q: 0.21, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C C G7 G7 G7 G7 C C"),
    mel: "79/.5 76/.5 72/.5 76/.5 79/1 84/1 83/.5 84/.5 83/.5 81/.5 79/2 77/.5 74/.5 71/.5 74/.5 77/1 83/1 81/.5 83/.5 81/.5 79/.5 77/2 79/.5 r/.5 79/.5 r/.5 77/.5 74/.5 71/1 77/.5 r/.5 77/.5 r/.5 76/.5 74/.5 71/1 72/.5 76/.5 79/.5 84/.5 83/.5 81/.5 79/.5 77/.5 76/1 79/1 72/1 r/1",
    fin: { q: 0.22, alza: 0, acordes: ACS("F C G7 G7"), mel: "81/1 81/.5 84/.5 81/.5 77/.5 81/1 79/1 79/.5 84/.5 79/.5 76/.5 79/1 77/.5 76/.5 74/.5 71/.5 74/.5 77/.5 83/1 79/.5 81/.5 83/.5 79/.5 77/.5 74/.5 71/1 72/2" } },
  { id: "corrido", grupo: "Mexicanas", nombre: "Corrido del compadre", dato: "Original, norteño", ritmo: "vals", voz: "acordeon", q: 0.24, n: 3, alza: 0, tono: AC("G"),
    acordes: ACS("G G D7 D7 D7 D7 G G C C G G D7 D7 G G"),
    mel: "71/1 74/1 71/1 67/2 71/1 69/1 72/1 69/1 66/3 69/1 72/1 74/1 78/2 76/1 74/1 71/1 74/1 79/3 76/1 79/1 76/1 72/2 76/1 74/1 79/1 74/1 71/3 72/1 76/1 74/1 72/1 69/1 66/1 67/3 67/1 r/2",
    fin: { q: 0.3, alza: 0, acordes: ACS("C G D7 D7"), mel: "76/1 79/1 84/1 83/1 79/1 74/1 72/1 76/1 74/1 72/1 69/1 66/1 67/2" } },
  { id: "tumbado", grupo: "Mexicanas", nombre: "Tumbado de la madrugada", dato: "Original, moderno con tuba", ritmo: "tumbado", voz: "trombon", q: 0.31, n: 3, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm Dm Gm Gm A7 A7 Dm Dm"),
    mel: "74/1.5 77/.5 81/1 77/3 79/1.5 77/.5 74/1 70/3 73/1.5 76/.5 79/1 81/1 79/1 76/1 77/1.5 76/.5 73/1 74/3",
    fin: { q: 0.4, alza: 0, acordes: ACS("Gm Dm A7"), mel: "79/1 82/1 79/1 77/1 81/1 77/1 76/1 73/1 76/1 74/2" } },
  { id: "son", grupo: "Mexicanas", nombre: "Son de los propósitos", dato: "Original, estilo mariachi", ritmo: "son", voz: "trompetas", q: 1 / 6, n: 6, alza: 0, tono: AC("G"),
    acordes: ACS("G C D7 G G C D7 G"),
    mel: "74/1 74/1 74/1 79/2 74/1 76/1 76/1 76/1 79/2 76/1 78/2 76/2 74/2 71/2 74/1 67/3 71/1 74/1 79/1 83/2 79/1 84/1 83/1 81/1 79/2 76/1 78/1 79/1 81/1 84/2 81/1 79/3 r/3",
    fin: { q: 0.18, alza: 0, acordes: ACS("C G D7"), mel: "76/2 79/2 84/2 83/2 79/2 74/2 72/1 74/1 76/1 78/1 81/1 84/1 79/3" } },
  { id: "ranchera", grupo: "Mexicanas", nombre: "Ranchera de las doce", dato: "Original, con mariachi", ritmo: "vals", voz: "trompetas", q: 0.25, n: 3, alza: 0, tono: AC("F"),
    acordes: ACS("F F C7 C7 C7 C7 F F F F7 Bb Bb F C7 F F"),
    mel: "77/2 76/1 77/1 81/2 79/2 77/1 76/3 76/2 74/1 76/1 79/2 77/2 76/1 72/3 81/2 79/1 81/1 84/2 82/2 81/1 79/1 77/1 74/1 77/1 81/1 84/1 82/1 79/1 76/1 77/3 77/1 r/2",
    fin: { q: 0.28, alza: 0, acordes: ACS("Bb Bb F C7"), mel: "82/2 81/1 79/1 77/1 74/1 77/1 81/1 84/1 82/1 79/1 76/1 77/2" } },
  { id: "polka", grupo: "Mexicanas", nombre: "Polka del adiós", dato: "Original, estilo norteño", ritmo: "polka", voz: "acordeon", q: 0.25, n: 4, alza: 0, tono: SOLM,
    acordes: [SOLM, SOLM, RE7, RE7, RE7, RE7, SOLM, [RE7, SOLM]],
    mel: "79/.5 78/.5 79/.5 83/.5 86/1 83/1 79/.5 78/.5 79/.5 83/.5 86/2 84/.5 83/.5 84/.5 81/.5 78/1 81/1 84/.5 83/.5 84/.5 81/.5 78/2 74/.5 78/.5 81/.5 84/.5 86/1 84/1 83/1 81/1 78/2 79/.5 81/.5 83/.5 84/.5 86/1 88/1 86/.5 84/.5 81/.5 78/.5 79/2",
    fin: { q: 0.25, alza: 0, acordes: [DO, SOLM, RE7], mel: "88/1 84/1 88/1 91/1 86/1 83/1 86/2 84/.5 83/.5 81/.5 78/.5 74/.5 78/.5 81/.5 84/.5 79/2" } },
  { id: "olas", grupo: "Mexicanas", nombre: "Sobre las olas", dato: "Vals de Juventino Rosas", ritmo: "vals", voz: "violin", q: 0.25, n: 3, alza: 0, tono: AC("C"),
    acordes: ACS("C C C C C C G7 G7 G7 G7 G7 G7 G7 G7 C C C C C C C C7 F F F Dm C C G7 G7 C C"),
    mel: "64/3 63/1 64/1 67/1 72/4 71/1 72/1 74/1 72/1 71/1 72/1 64/1 67/1 71/4 r/2 64/3 64/1 65/1 67/1 71/4 70/1 71/1 72/1 71/1 70/1 71/1 65/1 69/1 64/4 r/2 64/3 63/1 64/1 67/1 72/4 71/1 72/1 74/1 72/1 71/1 72/1 71/1 70/1 69/4 r/2 69/3 74/1 77/1 81/1 79/4 77/1 76/1 76/1 74/1 72/1 71/1 72/1 74/1 72/4 r/2",
    fin: { q: 0.2, alza: 0, acordes: ACS("F Dm C C G7 G7"), mel: "69/3 74/1 77/1 81/1 79/4 77/1 76/1 76/1 74/1 72/1 71/1 72/1 74/1 72/2" } },
  { id: "golondrina", grupo: "Mexicanas", nombre: "La golondrina", dato: "La de las despedidas", ritmo: "vals", voz: "trompetas", q: 0.25, n: 3, alza: 1, tono: AC("G"),
    acordes: ACS("G G G G G D7 D7 D7 G G G G G D7 D7 D7"),
    mel: "62/1 67/2 69/1 71/5 69/1 71/2 72/1 74/2 76/1 76/4.5 74/.5 72/.5 71/.5 69/2 62/1 67/2 69/1 71/5 74/.34 76/.33 74/.33 73/2 74/1 76/2 74/1 69/4.5 71/.5 72/.5 71/.5 69/2",
    fin: { q: 0.25, alza: 0, acordes: ACS("C Cm G G D7"), mel: "76/2 76/1 72/2 69/1 71/3 71/2 74/1 72/2 66/1 67/2" } },
  { id: "sonidera", grupo: "Fiesta", nombre: "Cumbia sonidera", dato: "Original, con teclado", ritmo: "cumbia", voz: "sinte", q: 0.56, n: 4, alza: 0, tono: AC("Em"),
    acordes: ACS("Em Em Am B7"),
    mel: "71/.5 76/.5 r/.5 76/.5 79/.5 78/.5 76/1 71/.5 76/.5 r/.5 76/.5 74/.5 72/.5 71/1 72/.5 76/.5 r/.5 76/.5 81/.5 79/.5 76/1 78/.5 75/.5 r/.5 71/.5 75/.5 78/.5 71/1",
    fin: { q: 0.47, alza: 0, acordes: ACS("Am B7"), mel: "72/.5 76/.5 81/.5 76/.5 72/.5 76/.5 81/1 78/.5 75/.5 71/.5 75/.5 78/.5 81/.5 78/1 76/2" } },
  { id: "mambo", grupo: "Fiesta", nombre: "Mambo de los abrazos", dato: "Original, con trompetas", ritmo: "salsa", voz: "trompetas", q: 0.3, n: 4, alza: 0, tono: AC("F"),
    acordes: ACS("F F C7 C7 C7 C7 F F"),
    mel: "77/.5 77/.5 r/.5 72/.5 77/.5 r/.5 81/1 79/.5 77/.5 r/.5 74/.5 72/1 r/1 76/.5 76/.5 r/.5 72/.5 76/.5 r/.5 79/1 82/.5 79/.5 r/.5 76/.5 72/1 r/1 82/.5 r/.5 82/.5 81/.5 79/.5 r/.5 76/1 79/.5 r/.5 79/.5 76/.5 72/.5 r/.5 70/1 69/.5 72/.5 77/.5 81/.5 84/1 81/.5 79/.5 77/1 r/.5 72/.5 77/1 r/1",
    fin: { q: 0.3, alza: 0, acordes: ACS("Bb F C7"), mel: "82/1 r/.5 81/.5 82/1 86/1 84/1 r/.5 81/.5 77/1 81/1 79/.5 82/.5 79/.5 76/.5 74/.5 76/.5 79/.5 76/.5 77/2" } },
  { id: "chacha", grupo: "Fiesta", nombre: "Chachachá del ponche", dato: "Original, con flauta", ritmo: "chacha", voz: "flauta", q: 0.48, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C Am Dm G7 C C7 F-G7 C"),
    mel: "r/1 79/.5 76/.5 72/.5 74/.5 76/1 r/1 76/.5 72/.5 69/.5 71/.5 72/1 r/1 77/.5 74/.5 69/.5 72/.5 74/1 r/1 79/.5 77/.5 74/.5 71/.5 74/1 r/1 79/.5 76/.5 72/.5 76/.5 79/1 r/1 82/.5 79/.5 76/.5 79/.5 82/1 81/1 77/1 79/.5 77/.5 74/1 72/1 r/1 72/.5 72/.5 72/1",
    fin: { q: 0.44, alza: 0, acordes: ACS("F-G7 C-G7"), mel: "81/.5 84/.5 81/.5 77/.5 79/.5 83/.5 79/.5 74/.5 76/.5 79/.5 76/.5 72/.5 74/.5 77/.5 74/.5 71/.5 72/2" } },
  { id: "bachata", grupo: "Fiesta", nombre: "Bachata del abrazo", dato: "Original, con requinto", ritmo: "bachata", voz: "guitarra", q: 0.46, n: 4, alza: 0, tono: AC("Am"),
    acordes: ACS("Am Am Dm Dm E7 E7 Am Am"),
    mel: "76/.5 72/.5 69/.5 72/.5 76/.5 81/.5 76/1 74/.5 72/.5 71/.5 72/.5 69/2 77/.5 74/.5 69/.5 74/.5 77/.5 81/.5 77/1 76/.5 74/.5 72/.5 74/.5 69/2 76/.5 71/.5 68/.5 71/.5 76/.5 80/.5 76/1 74/.5 71/.5 68/.5 71/.5 74/1 76/1 72/.5 76/.5 81/.5 76/.5 72/.5 71/.5 72/1 69/1.5 r/2.5",
    fin: { q: 0.44, alza: 0, acordes: ACS("Dm E7"), mel: "74/.5 77/.5 81/.5 77/.5 74/.5 77/.5 81/1 80/.5 76/.5 71/.5 76/.5 74/.5 71/.5 68/1 69/2" } },
  { id: "disco", grupo: "Fiesta", nombre: "Pista de medianoche", dato: "Original, disco", ritmo: "disco", voz: "violin", q: 0.48, n: 4, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm Dm Bb C Dm Dm Gm A7"),
    mel: "74/.5 r/.5 77/.5 74/.5 81/1 79/.5 77/.5 74/.5 r/.5 77/.5 74/.5 72/1 74/1 82/.5 r/.5 81/.5 77/.5 74/1 77/1 79/.5 r/.5 76/.5 79/.5 84/1 79/1 81/.5 r/.5 77/.5 81/.5 86/1 84/.5 81/.5 77/.5 r/.5 74/.5 77/.5 81/1 77/1 79/.5 82/.5 79/.5 74/.5 70/1 74/1 73/.5 76/.5 79/.5 81/.5 79/.5 76/.5 73/1",
    fin: { q: 0.46, alza: 0, acordes: ACS("Gm A7"), mel: "79/.5 82/.5 86/.5 82/.5 79/1 82/1 81/.5 79/.5 76/.5 73/.5 76/1 73/1 74/2" } },
  { id: "ska", grupo: "Fiesta", nombre: "Ska de la cuadra", dato: "Original, para brincar", ritmo: "ska", voz: "trompetas", q: 0.36, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C Am F G7 C Am F-G7 C"),
    mel: "72/.5 72/.5 76/.5 79/.5 84/1 79/1 81/.5 79/.5 76/.5 72/.5 76/1 r/1 77/.5 77/.5 81/.5 84/.5 81/1 77/1 79/.5 77/.5 74/.5 71/.5 74/1 r/1 72/.5 72/.5 76/.5 79/.5 84/1 88/1 84/.5 81/.5 79/.5 76/.5 81/1 r/1 81/.5 84/.5 81/.5 77/.5 79/.5 83/.5 79/.5 74/.5 72/1 r/.5 67/.5 72/1 r/1",
    fin: { q: 0.31, alza: 0, acordes: ACS("F G7 C-G7"), mel: "77/.5 81/.5 84/.5 81/.5 77/1 81/1 79/.5 83/.5 86/.5 83/.5 79/1 83/1 84/.5 79/.5 76/.5 79/.5 83/.5 79/.5 74/.5 71/.5 72/2" } },
  { id: "brindis", grupo: "Fiesta", nombre: "El brindis", dato: "De La traviata, de Verdi", ritmo: "vals", voz: "violin", q: 0.24, n: 3, alza: 1, tono: AC("Bb"),
    acordes: ACS("Bb Bb Bb Bb Bb Bb F7 F7 Bb Bb Bb Bb Bb Bb Bb Bb F7 F7 Bb Bb F7 F7 Bb Bb F7 F7 F7 Bb"),
    mel: "65/1 74/4 65/1 74/1 74/1 65/1 74/1 74/1 73/1 74/1 77/4 75/1 74/1 72/1 72/.5 71/.5 72/.5 74/.5 72/1 72/.5 71/.5 72/.5 74/.5 72/2 70/1 65/1 r/1 65/1 74/4 65/1 74/1 74/1 65/1 74/1 74/1 73/1 74/1 77/4 75/1 74/1 72/1 72/.5 71/.5 72/.5 74/.5 72/1 72/.5 71/.5 72/.5 74/.5 70/2 r/1 r/2 70/1 75/2 75/1 75/1 75/.5 74/.5 75/.5 77/.5 75/2 74/1 74/2 65/1 72/2 72/1 72/1 72/.5 71/.5 72/.5 74/.5 72/3 70/1 r/1",
    fin: { q: 0.28, alza: 1, acordes: ACS("Bb Bb F7 F7"), mel: "74/1 77/4 75/1 74/1 72/1 72/.5 71/.5 72/.5 74/.5 72/1 72/.5 71/.5 72/.5 74/.5 70/2" } },
  { id: "funiculi", grupo: "Fiesta", nombre: "Funiculì, funiculà", dato: "Napolitana, de 1880", ritmo: "son", voz: "trompetas", q: 0.155, n: 6, alza: 1, tono: AC("C"),
    acordes: ACS("C C C C C-G7 C C-G7 C G7 G7 D7 G7 G7 G7 F C C C C7 F F C G7 C"),
    mel: "79/1 84/8 84/1 83/2 83/1 79/2 79/1 81/2 81/1 76/3 76/5 76/1 74/2 72/1 72/8 76/1 74/2 72/1 72/5 r/1 83/3 81/1 r/2 83/3 81/1 r/2 84/2 83/1 81/2 84/1 83/4 r/2 83/3 81/1 r/2 83/3 81/1 r/2 84/2 83/1 81/2 84/1 79/1 r/1 76/1 76/2 76/1 76/2 76/1 76/2 76/1 76/2 76/1 76/2 76/1 76/2 76/1 76/2 76/1 84/6 86/2 84/1 81/2 84/1 79/1 r/1 76/1 76/2 77/1 79/2 77/1 76/2 74/1 72/2 r/3",
    fin: { q: 0.16, alza: 0, acordes: ACS("F F C G7"), mel: "84/6 86/2 84/1 81/2 84/1 79/1 r/1 76/1 76/2 77/1 79/2 77/1 76/2 74/1 72/3" } },
  { id: "tarantela", grupo: "Fiesta", nombre: "Tarantela", dato: "Tradicional napolitana", ritmo: "son", voz: "acordeon", q: 0.16, n: 6, alza: 3, tono: AC("Am"),
    acordes: ACS("Am Am Dm Am E7 Am E7 Am C G7 G7 C C G7 G7 C Am-E7 Am-E7 Am-E7 Am Am-Dm C-Dm Am-E7 Am"),
    mel: "81/2 81/1 76/2 76/1 81/2 81/1 76/2 76/1 76/2 76/1 77/2 77/1 77/1 79/1 77/1 77/2 76/1 76/1 77/1 76/1 76/2 74/1 74/1 76/1 74/1 74/2 72/1 72/1 74/1 72/1 72/2 71/1 72/2 71/1 69/3 76/2 77/1 79/2 79/1 81/2 79/1 77/2 76/1 74/2 76/1 77/2 77/1 79/2 77/1 76/2 74/1 72/2 76/1 79/2 79/1 81/2 79/1 77/2 76/1 74/2 76/1 77/1 79/1 77/1 76/2 74/1 72/3 69/2 71/1 72/1 71/1 72/1 74/1 72/1 71/1 72/1 71/1 72/1 74/1 72/1 71/1 72/1 71/1 69/1 68/1 69/1 71/1 69/3 69/2 71/1 72/1 71/1 72/1 74/1 72/1 74/1 76/1 74/1 76/1 77/1 76/1 74/1 72/1 71/1 69/1 68/1 69/1 71/1 69/3",
    fin: { q: 0.18, alza: 3, acordes: ACS("Am-Dm C-Dm Am-E7"), mel: "69/2 71/1 72/1 71/1 72/1 74/1 72/1 74/1 76/1 74/1 76/1 77/1 76/1 74/1 72/1 71/1 69/1 68/1 69/1 71/1 69/3" } },
  { id: "cancan", grupo: "Fiesta", nombre: "Can-can", dato: "Offenbach, el de las patadas", ritmo: "polka", voz: "campana", q: 0.25, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C-G7 C G7 C-G7 C-G7 C G7 C"),
    mel: "72/2 74/.5 77/.5 76/.5 74/.5 79/1 79/1 79/.5 81/.5 76/.5 77/.5 74/1 74/1 74/.5 77/.5 76/.5 74/.5 72/.5 84/.5 83/.5 81/.5 79/.5 77/.5 76/.5 74/.5 72/2 74/.5 77/.5 76/.5 74/.5 79/1 79/1 79/.5 81/.5 76/.5 77/.5 74/1 74/1 74/.5 77/.5 76/.5 74/.5 72/.5 79/.5 74/.5 76/.5 72/1 r/1",
    fin: { q: 0.25, alza: 0, acordes: ACS("C G7 C-G7"), mel: "79/1 79/1 79/.5 81/.5 76/.5 77/.5 74/1 74/1 74/.5 77/.5 76/.5 74/.5 72/.5 84/.5 83/.5 81/.5 79/.5 77/.5 76/.5 74/.5 72/2" } },
  { id: "santos", grupo: "Fiesta", nombre: "La marcha de los santos", dato: "Tradicional de Nueva Orleans", ritmo: "banda", voz: "trompetas", q: 0.25, n: 4, alza: 3, tono: AC("G"),
    acordes: ACS("G G G G G G D7 D7 G G7 C C G D7 G G"),
    mel: "67/1 71/1 72/1 74/4 r/1 67/1 71/1 72/1 74/4 r/1 67/1 71/1 72/1 74/2 71/2 67/2 71/2 69/4 r/1 71/1 71/1 69/1 67/3 67/1 71/2 74/1 74/1 72/4 r/2 71/1 72/1 74/2 71/2 67/2 69/2 67/4 r/1",
    fin: { q: 0.3, alza: 2, acordes: ACS("G D7"), mel: "71/1 72/1 74/2 71/2 67/2 69/2 67/2" } },
  { id: "perreo", grupo: "Reguetón", nombre: "Perreo de las uvas", dato: "Original, para bailar", ritmo: "regueton", voz: "pluma", q: 0.64, n: 4, alza: 0, tono: AC("Am"),
    acordes: ACS("Am Dm E7 Am"),
    mel: "69/.75 72/.75 76/.5 r/.5 74/.5 72/1 74/.75 77/.75 74/.5 r/.5 72/.5 69/1 71/.75 74/.75 76/.5 r/.5 80/.5 76/.5 74/.5 72/.75 71/.75 69/1.5 r/1",
    fin: { q: 0.6, alza: 0, acordes: ACS("Dm E7"), mel: "74/.5 77/.5 81/.5 77/.5 74/.5 77/.5 81/1 80/.5 76/.5 74/.5 71/.5 69/2" } },
  { id: "fuego", grupo: "Reguetón", nombre: "Fuego a las doce", dato: "Original, con silbido", ritmo: "regueton", voz: "silbido", q: 0.63, n: 4, alza: 0, tono: AC("Em"),
    acordes: ACS("Em C Am B7"),
    mel: "r/.5 71/.5 71/.5 76/.5 79/.75 78/.75 76/.5 r/.5 72/.5 72/.5 76/.5 79/.75 76/.75 72/.5 r/.5 69/.5 72/.5 76/.5 81/.75 79/.75 76/.5 75/.75 78/.75 81/.5 78/1 75/1",
    fin: { q: 0.6, alza: 0, acordes: ACS("C B7"), mel: "72/.5 76/.5 79/.5 76/.5 72/.5 76/.5 79/1 78/.5 75/.5 71/.5 75/.5 76/2" } },
  { id: "amanezca", grupo: "Reguetón", nombre: "Hasta que amanezca", dato: "Original, de antro", ritmo: "regueton", voz: "sinte", q: 0.66, n: 4, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm Bb C Am"),
    mel: "81/.5 77/.5 74/.5 77/1 r/.5 76/.5 74/.5 82/.5 77/.5 74/.5 77/1 r/.5 74/.5 70/.5 79/.5 76/.5 72/.5 76/1 r/.5 74/.5 72/.5 76/.75 72/.75 69/.5 r/.5 72/.5 76/.5 r/.5",
    fin: { q: 0.6, alza: 0, acordes: ACS("Bb A7"), mel: "70/.5 74/.5 77/.5 74/.5 82/.5 81/.5 77/1 76/.5 73/.5 76/.5 79/.5 74/2" } },
  { id: "dembow", grupo: "Reguetón", nombre: "Dembow de la cuadra", dato: "Original, más rápido", ritmo: "regueton", voz: "trompetas", q: 0.52, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C G7 F G7"),
    mel: "76/.5 76/.25 76/.25 79/.5 76/.5 72/1 r/.5 72/.5 74/.5 74/.25 74/.25 77/.5 74/.5 71/1 r/.5 71/.5 72/.5 72/.25 72/.25 77/.5 81/.5 79/1 r/.5 77/.5 79/.5 77/.5 74/.5 71/.5 74/.5 r/.5 67/.5 r/.5",
    fin: { q: 0.55, alza: 0, acordes: ACS("F G7"), mel: "77/.5 77/.25 77/.25 81/.5 84/.5 81/.5 77/.5 81/1 79/.5 83/.5 86/.5 83/.5 84/2" } },
  { id: "beso", grupo: "Reguetón", nombre: "Un beso a medianoche", dato: "Original, romántico", ritmo: "regueton", voz: "flauta", q: 0.7, n: 4, alza: 0, tono: AC("F"),
    acordes: ACS("F C Dm Bb"),
    mel: "72/.5 77/1 76/.5 77/.5 81/1 r/.5 79/.5 76/1 74/.5 76/.5 72/1 r/.5 74/.5 77/1 76/.5 77/.5 81/1 r/.5 82/.5 81/.5 77/.5 74/.5 76/.5 r/.5 77/.5 r/.5",
    fin: { q: 0.62, alza: 0, acordes: ACS("Bb C7"), mel: "74/.5 77/.5 82/.5 81/.5 77/.5 74/.5 77/1 76/.5 79/.5 82/.5 79/.5 77/2" } },
  { id: "cumbia", grupo: "Fin de año", nombre: "Cumbia de las doce", dato: "Original, con acordeón", ritmo: "cumbia", voz: "acordeon", q: 0.5, n: 4, alza: 0, tono: LA,
    acordes: [LA, MI7, REm, [MI7, LA]],
    mel: "r/.5 69/.5 72/.5 76/.5 74/.5 72/.5 74/1 r/.5 68/.5 71/.5 74/.5 72/.5 71/.5 72/1 r/.5 69/.5 74/.5 77/.5 76/.5 74/.5 76/1 76/.5 74/.5 72/.5 71/.5 69/2",
    fin: { q: 0.5, alza: 0, acordes: [[LA, REm], [MI7, MI7]], mel: "69/.5 72/.5 76/.5 81/.5 77/.5 76/.5 74/.5 77/.5 76/.5 74/.5 71/.5 68/.5 69/2" } },
  { id: "recalentado", grupo: "Fin de año", nombre: "Cumbia del recalentado", dato: "Original, con trompetas", ritmo: "cumbia", voz: "trompetas", q: 0.5, n: 4, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm Gm A7 Dm"),
    mel: "74/.5 74/.5 r/.5 69/.5 74/.5 76/.5 77/1 77/.5 74/.5 r/.5 70/.5 74/.5 76/.5 74/1 73/.5 73/.5 r/.5 69/.5 73/.5 74/.5 76/1 77/.5 76/.5 74/.5 73/.5 74/2",
    fin: { q: 0.5, alza: 0, acordes: ACS("Dm-Gm A7"), mel: "74/.5 77/.5 81/.5 79/.5 77/.5 74/.5 70/.5 74/.5 73/.5 76/.5 79/.5 76/.5 74/2" } },
  { id: "merengue", grupo: "Fin de año", nombre: "Merengue de las uvas", dato: "Original, con saxofón", ritmo: "merengue", voz: "sax", q: 0.25, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C C G7 G7 G7 G7 G7-C C"),
    mel: "72/.5 76/.5 79/.5 76/.5 72/.5 76/.5 79/1 81/.5 79/.5 76/.5 79/.5 76/2 71/.5 74/.5 79/.5 74/.5 71/.5 74/.5 79/1 81/.5 79/.5 77/.5 79/.5 74/2 74/.5 77/.5 81/.5 77/.5 74/.5 77/.5 81/1 83/.5 81/.5 79/.5 77/.5 79/2 77/.5 76/.5 74/.5 71/.5 72/1 76/1 72/1 67/1 72/2",
    fin: { q: 0.3, alza: 0, acordes: ACS("F-C G7 G7"), mel: "81/.5 79/.5 77/.5 81/.5 79/.5 77/.5 76/.5 79/.5 77/.5 76/.5 74/.5 77/.5 76/.5 74/.5 71/.5 67/.5 74/.5 77/.5 79/.5 83/.5 84/2" } },
  { id: "salsa", grupo: "Fin de año", nombre: "Salsa de medianoche", dato: "Original, con piano y trompetas", ritmo: "salsa", voz: "trompetas", q: 0.3, n: 4, alza: 0, tono: AC("Am"),
    acordes: ACS("Am Dm E7 Am F G E7 Am"),
    mel: "r/.5 76/.5 76/.5 72/.5 r/.5 69/.5 72/.5 76/.5 77/1.5 74/.5 r/.5 69/.5 74/1 r/.5 76/.5 74/.5 71/.5 r/.5 68/.5 71/.5 74/.5 72/1.5 71/.5 69/2 r/.5 81/.5 81/.5 77/.5 r/.5 72/.5 77/.5 81/.5 79/1.5 74/.5 r/.5 71/.5 74/1 r/.5 80/.5 76/.5 74/.5 r/.5 71/.5 74/.5 76/.5 76/1.5 72/.5 69/2",
    fin: { q: 0.38, alza: 0, acordes: ACS("Am-Dm E7"), mel: "69/.5 72/.5 76/.5 81/.5 r/.5 77/.5 74/.5 77/.5 76/.5 80/.5 83/.5 80/.5 76/.5 74/.5 71/.5 68/.5 69/2" } },
  { id: "banda", grupo: "Fin de año", nombre: "Banda del 31", dato: "Original, con tuba y clarinetes", ritmo: "banda", voz: "clarinete", q: 0.25, n: 4, alza: 0, tono: AC("F"),
    acordes: ACS("F F C7 C7 C7 C7 F-C7 F"),
    mel: "72/.5 74/.5 72/.5 69/.5 72/1 77/1 76/.5 77/.5 76/.5 74/.5 72/2 70/.5 72/.5 70/.5 67/.5 70/1 76/1 74/.5 76/.5 74/.5 72/.5 70/2 72/.5 74/.5 76/.5 77/.5 79/1 76/1 82/.5 81/.5 79/.5 76/.5 79/2 81/1 77/1 79/.5 77/.5 76/.5 74/.5 72/.5 76/.5 77/1 r/.5 72/.5 77/1",
    fin: { q: 0.25, alza: 0, acordes: ACS("Bb F C7"), mel: "82/1 82/.5 81/.5 79/.5 77/.5 74/1 81/1 81/.5 79/.5 77/.5 74/.5 72/1 70/.5 72/.5 74/.5 76/.5 77/.5 76/.5 74/.5 72/.5 77/2" } },
  { id: "rock", grupo: "Fin de año", nombre: "Rock del brindis", dato: "Original, para brincar", ritmo: "rock", voz: "sax", q: 0.3, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7"),
    mel: "72/.5 72/.5 76/.5 79/.5 81/.5 79/.5 76/1 r/.5 79/.5 82/.5 81/.5 79/.5 76/.5 72/1 72/.5 72/.5 76/.5 79/.5 81/.5 79/.5 76/1 82/1 81/1 79/2 77/.5 77/.5 81/.5 84/.5 86/.5 84/.5 81/1 r/.5 84/.5 87/.5 86/.5 84/.5 81/.5 77/1 72/.5 72/.5 76/.5 79/.5 81/.5 79/.5 76/1 r/.5 79/.5 82/.5 81/.5 79/.5 76/.5 72/1 79/1 83/.5 86/.5 79/2 77/1 81/.5 84/.5 77/2 72/.5 76/.5 79/.5 82/.5 81/.5 79/.5 76/1 74/.5 77/.5 79/.5 83/.5 79/2",
    fin: { q: 0.28, alza: 0, acordes: ACS("G7 F7 C7"), mel: "79/1 83/.5 86/.5 79/1 83/1 77/1 81/.5 84/.5 77/1 81/1 72/.5 76/.5 79/.5 82/.5 81/.5 79/.5 76/.5 74/.5 72/2" } },
  { id: "electro", grupo: "Fin de año", nombre: "Cuenta regresiva", dato: "Original, electrónica", ritmo: "electro", voz: "sinte", q: 0.46, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("Am F C G"),
    mel: "69/.5 72/.5 76/.5 81/.5 76/.5 72/.5 76/1 69/.5 72/.5 77/.5 81/.5 77/.5 72/.5 77/1 67/.5 72/.5 76/.5 79/.5 76/.5 72/.5 76/1 67/.5 71/.5 74/.5 79/.5 83/.5 79/.5 74/1",
    fin: { q: 0.46, alza: 0, acordes: ACS("Am-F G"), mel: "81/.5 76/.5 72/.5 76/.5 77/.5 81/.5 84/.5 81/.5 79/.5 83/.5 86/.5 83/.5 84/2" } },
  { id: "azotea", grupo: "Fin de año", nombre: "Luces en la azotea", dato: "Original, tranquila con guitarra", ritmo: "guitarra", voz: "guitarra", q: 0.6, n: 4, alza: 0, tono: AC("G"),
    acordes: ACS("G Bm C Cm G Am D7 D7"),
    mel: "71/1.5 74/.5 79/1 78/1 78/1.5 74/.5 71/2 72/1 76/1 79/1.5 76/.5 75/1.5 72/.5 67/2 74/1 71/1 67/1 71/1 72/1.5 71/.5 69/2 66/1 69/1 72/1 74/1 71/.5 72/.5 69/3",
    fin: { q: 0.6, alza: 0, acordes: ACS("C D7"), mel: "72/1 76/1 79/1 76/1 74/1 66/1 67/2" } },
  { id: "deseos", grupo: "Año nuevo", nombre: "Cumbia de los doce deseos", dato: "Original, con acordeón", ritmo: "cumbia", voz: "acordeon", q: 0.52, n: 4, alza: 0, tono: AC("Gm"),
    acordes: ACS("Gm Eb F Bb Gm Cm D7 Gm"),
    mel: "79/1 75/.5 r/.5 74/.5 75/.5 70/1 r/.5 70/.5 72/1 75/.5 74/.5 70/1 77/1 72/.5 r/.5 72/.5 74/.5 69/1 r/.5 69/.5 70/.5 72/.5 74/2 82/1 79/.5 r/.5 79/.5 81/.5 82/1 84/.5 82/.5 79/1 75/.5 72/.5 75/1 81/.5 78/.5 74/.5 72/.5 74/.5 r/.5 69/.5 72/.5 70/.5 69/.5 67/2 r/1",
    fin: { q: 0.48, alza: 0, acordes: ACS("Cm D7"), mel: "75/.5 79/.5 84/.5 82/.5 79/.5 75/.5 72/1 74/.5 78/.5 81/.5 84/.5 81/.5 78/.5 74/1 79/2" } },
  { id: "lentejas", grupo: "Año nuevo", nombre: "Lentejas de la suerte", dato: "Original, cumbia con flauta", ritmo: "cumbia", voz: "flauta", q: 0.5, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C C F C Dm G7 F-G7 C"),
    mel: "72/.5 76/.5 79/1 r/.5 76/.5 74/.5 76/.5 72/1 r/.5 67/.5 72/.5 74/.5 76/1 81/.5 r/.5 81/.5 79/.5 77/1 r/.5 72/.5 76/.5 74/.5 72/1 67/2 77/.5 74/.5 r/.5 69/.5 74/.5 77/.5 81/1 83/1 79/.5 r/.5 77/.5 74/.5 71/1 72/.5 77/.5 r/.5 77/.5 79/.5 r/.5 74/.5 71/.5 72/.5 r/.5 76/.5 r/.5 72/1 r/1",
    fin: { q: 0.48, alza: 0, acordes: ACS("F G7"), mel: "81/.5 77/.5 72/.5 77/.5 81/1 84/1 83/.5 79/.5 74/.5 79/.5 83/.5 r/.5 79/.5 r/.5 84/2" } },
  { id: "minuto", grupo: "Año nuevo", nombre: "Salsa del primer minuto", dato: "Original, con trombones", ritmo: "salsa", voz: "trombon", q: 0.3, n: 4, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm Dm Gm A7 Bb C A7 Dm"),
    mel: "74/1 r/.5 77/.5 r/.5 74/.5 r/.5 69/.5 74/.5 r/.5 76/.5 77/.5 r/.5 76/.5 74/1 79/1.5 77/.5 r/.5 74/.5 70/.5 74/.5 76/1.5 73/.5 69/1 r/1 82/1 r/.5 81/.5 r/.5 77/.5 74/1 79/1 r/.5 77/.5 r/.5 76/.5 72/1 76/.5 79/.5 r/.5 82/.5 81/.5 r/.5 76/.5 73/.5 77/.5 r/.5 76/.5 r/.5 74/1 r/1",
    fin: { q: 0.36, alza: 0, acordes: ACS("Gm A7"), mel: "79/.5 r/.5 82/.5 79/.5 r/.5 74/.5 79/1 81/.5 r/.5 79/.5 76/.5 r/.5 73/.5 76/1 74/2" } },
  { id: "calzon", grupo: "Año nuevo", nombre: "Guaracha del calzón rojo", dato: "Original, con trompetas", ritmo: "sonora", voz: "trompetas", q: 0.34, n: 4, alza: 0, tono: AC("G"),
    acordes: ACS("G C D7 G Em Am D7 G"),
    mel: "74/.5 79/.5 r/.5 78/.5 79/.5 r/.5 83/1 84/.5 r/.5 83/.5 81/.5 79/1 r/1 78/.5 81/.5 r/.5 80/.5 81/.5 r/.5 84/1 83/.5 r/.5 81/.5 78/.5 79/1 r/1 71/.5 76/.5 79/.5 r/.5 83/1 81/.5 79/.5 76/.5 r/.5 72/.5 r/.5 76/.5 79/.5 81/1 81/.5 78/.5 r/.5 74/.5 72/.5 r/.5 78/.5 81/.5 79/.5 r/.5 74/.5 r/.5 67/1 r/1",
    fin: { q: 0.36, alza: 0, acordes: ACS("C D7"), mel: "76/.5 79/.5 84/.5 r/.5 84/.5 83/.5 r/1 81/.5 78/.5 74/.5 r/.5 78/.5 81/.5 r/1 79/2" } },
  { id: "vecindad", grupo: "Año nuevo", nombre: "Sonora de la vecindad", dato: "Original, con saxofón", ritmo: "sonora", voz: "sax", q: 0.43, n: 4, alza: 0, tono: AC("F"),
    acordes: ACS("F Dm Gm C7 Am Dm Gm-C7 F"),
    mel: "69/.5 72/.5 77/1 77/.5 79/.5 81/1 77/1.5 74/.5 69/2 70/.5 74/.5 79/1 79/.5 81/.5 82/1 79/1.5 76/.5 72/1 r/1 84/1 81/.5 84/.5 r/.5 81/.5 76/1 77/1 74/.5 77/.5 r/.5 74/.5 69/1 82/.5 79/.5 74/.5 79/.5 76/.5 79/.5 82/.5 79/.5 81/.5 79/.5 77/2 r/1",
    fin: { q: 0.44, alza: 0, acordes: ACS("Bb C7"), mel: "74/.5 77/.5 82/1 82/.5 81/.5 77/1 76/.5 79/.5 82/1 79/.5 76/.5 72/1 77/2" } },
  { id: "luceros", grupo: "Año nuevo", nombre: "Gaita de los luceros", dato: "Original, estilo zuliano", ritmo: "gaita", voz: "trompetas", q: 0.15, n: 6, alza: 0, tono: AC("D"),
    acordes: ACS("D G A7 D Bm Em A7 D"),
    mel: "78/1 76/1 78/1 81/2 78/1 79/2 78/1 79/1 81/1 83/1 85/2 81/1 79/1 78/1 76/1 78/3 r/1 74/1 76/1 78/2 83/1 83/1 81/1 78/1 79/2 76/1 71/1 74/1 76/1 73/1 76/1 79/1 81/2 79/1 78/1 76/1 74/2 r/2",
    fin: { q: 0.15, alza: 0, acordes: ACS("G D A7 A7"), mel: "79/1 83/1 86/1 83/2 79/1 81/2 78/1 74/1 78/1 81/1 79/1 76/1 73/1 76/1 79/1 81/1 85/2 81/1 79/1 76/1 73/1 74/2" } },
  { id: "diciembre", grupo: "Año nuevo", nombre: "Gaita del otro diciembre", dato: "Original, con flauta y tambora", ritmo: "gaita", voz: "flauta", q: 0.16, n: 6, alza: 0, tono: AC("Em"),
    acordes: ACS("Em Em Am Em C D B7 Em"),
    mel: "71/2 76/1 76/2 74/1 76/1 78/1 79/1 76/3 81/2 79/1 76/1 72/1 76/1 79/2 78/1 76/3 72/1 76/1 79/1 84/2 83/1 81/2 78/1 74/1 78/1 81/1 83/1 81/1 78/1 75/2 78/1 76/3 r/3",
    fin: { q: 0.16, alza: 0, acordes: ACS("Am Em B7 B7"), mel: "81/2 76/1 72/1 76/1 81/1 79/2 76/1 71/1 76/1 79/1 78/1 75/1 71/1 75/1 78/1 81/1 83/2 81/1 78/1 75/1 78/1 76/2" } },
  { id: "copa", grupo: "Año nuevo", nombre: "Copa en alto", dato: "Original, balada para brindar", ritmo: "balada", voz: "violin", q: 0.66, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C E7 Am F C Dm G7 C"),
    mel: "76/1.5 74/.5 72/1 79/1 80/1.5 76/.5 74/2 81/1 r/.5 79/.5 76/1 72/1 77/1.5 76/.5 77/1 81/1 79/2 84/1 83/1 81/1 77/.5 79/.5 81/1 74/1 71/1 74/1 77/1.5 74/.5 72/3 r/1",
    fin: { q: 0.66, alza: 0, acordes: ACS("F-G7"), mel: "81/1 77/.5 81/.5 83/1 79/.5 74/.5 72/2" } },
  { id: "cafe", grupo: "Año nuevo", nombre: "Primer café del año", dato: "Original, bolero con guitarra", ritmo: "bolero", voz: "guitarra", q: 0.56, n: 4, alza: 0, tono: AC("G"),
    acordes: ACS("G Em Cm D7 G B7 C-D7 G"),
    mel: "74/1 71/.5 74/.5 79/1.5 78/.5 76/3 r/1 75/1 72/.5 75/.5 79/1.5 75/.5 74/3 r/1 71/.5 74/.5 79/.5 81/.5 83/2 81/.5 78/.5 75/.5 78/.5 83/2 79/1 76/1 78/1 74/.5 72/.5 71/1 69/1 67/1 r/1",
    fin: { q: 0.6, alza: 0, acordes: ACS("C-D7"), mel: "76/.5 79/.5 84/1 81/.5 78/.5 74/1 79/2" } },
  { id: "maleta", grupo: "Año nuevo", nombre: "Merengue de la maleta", dato: "Original, con acordeón", ritmo: "merengue", voz: "acordeon", q: 0.25, n: 4, alza: 0, tono: AC("Dm"),
    acordes: ACS("Dm C Bb A7 Dm Gm A7 Dm"),
    mel: "81/.5 77/.5 74/.5 77/.5 81/.5 r/.5 81/1 79/.5 76/.5 72/.5 76/.5 79/.5 r/.5 79/1 77/.5 74/.5 70/.5 74/.5 77/.5 r/.5 82/1 81/.5 76/.5 73/.5 76/.5 79/.5 r/.5 81/1 86/1 81/.5 77/.5 r/.5 77/.5 79/.5 81/.5 82/.5 r/.5 79/.5 r/.5 74/.5 79/.5 82/1 79/.5 r/.5 81/.5 r/.5 76/.5 73/.5 76/.5 79/.5 77/.5 76/.5 74/1 r/.5 69/.5 74/1",
    fin: { q: 0.3, alza: 0, acordes: ACS("Gm A7 A7"), mel: "82/.5 79/.5 74/.5 79/.5 82/.5 r/.5 86/1 85/.5 81/.5 76/.5 81/.5 85/.5 r/.5 81/1 79/.5 76/.5 73/.5 76/.5 79/.5 r/.5 81/.5 r/.5 74/2" } },
  { id: "auld", grupo: "Año nuevo", nombre: "Auld Lang Syne", dato: "La del brindis de las doce", ritmo: "polka", voz: "campana", q: 1 / 3, n: 4, alza: 1, tono: FA7,
    acordes: [FA7, DO7, FA7, SIb, FA7, DO7, [SIb, DO7], FA7],
    mel: "60/1 65/1.5 65/.5 65/1 69/1 67/1.5 65/.5 67/1 69/1 65/1.5 65/.5 69/1 72/1 74/3 74/1 72/1.5 69/.5 69/1 65/1 67/1.5 65/.5 67/1 69/1 65/1.5 62/.5 62/1 60/1 65/3",
    fin: { q: 0.27, alza: 1, acordes: [FA7, DO7, [SIb, DO7]], mel: "74/1 72/1.5 69/.5 69/1 65/1 67/1.5 65/.5 67/1 69/1 65/1.5 62/.5 62/1 60/1 65/2" } },
  { id: "alegria", grupo: "Año nuevo", nombre: "Himno a la alegría", dato: "Beethoven, Novena sinfonía", ritmo: "polka", voz: "campana", q: 1 / 3, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C G7 C C-G7 C G7 C G7-C"),
    mel: "76/1 76/1 77/1 79/1 79/1 77/1 76/1 74/1 72/1 72/1 74/1 76/1 76/1.5 74/.5 74/2 76/1 76/1 77/1 79/1 79/1 77/1 76/1 74/1 72/1 72/1 74/1 76/1 74/1.5 72/.5 72/2",
    fin: { q: 0.34, alza: 0, acordes: ACS("G7 C G7"), mel: "79/1 77/1 76/1 74/1 72/1 72/1 74/1 76/1 74/1.5 72/.5 72/2" } },
  { id: "companero", grupo: "Año nuevo", nombre: "Es un buen compañero", dato: "La de los brindis", ritmo: "son", voz: "campana", q: 1 / 6, n: 6, alza: 1, tono: AC("G"),
    acordes: ACS("G C-G D7 G G C-G G-D7 G G-C G G-C G G C-G G-D7 G"),
    mel: "67/1 71/2 71/1 71/1 69/1 71/1 72/3 71/2 71/1 69/2 69/1 69/1 67/1 69/1 71/3 67/2 67/1 71/2 71/1 71/1 69/1 71/1 72/3 71/2 74/1 71/2 67/1 69/1 67/1 69/1 67/3 67/2 74/1 74/2 71/1 76/2 76/1 74/3 74/2 74/1 74/2 71/1 76/2 76/1 74/3 74/2 67/1 71/2 71/1 71/1 69/1 71/1 72/3 71/2 74/1 71/2 67/1 69/1 67/1 69/1 67/3 67/2",
    fin: { q: 0.18, alza: 1, acordes: ACS("G C-G G-D7"), mel: "67/1 71/2 71/1 71/1 69/1 71/1 72/3 71/2 74/1 71/2 67/1 69/1 67/1 69/1 67/3" } },
  { id: "radetzky", grupo: "Año nuevo", nombre: "Marcha Radetzky", dato: "Strauss, la de aplaudir", ritmo: "banda", voz: "clarinete", q: 0.29, n: 4, alza: 1, tono: AC("D"), palmas: true,
    acordes: ACS("D D D D A7 D A7 A7 D D D D E7 E7 A7 D"),
    mel: "78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 76/.5 r/.5 74/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 83/.5 r/.5 81/.5 r/.5 81/.5 78/.5 79/.5 r/.5 83/.5 r/.5 81/.5 r/.5 81/.5 76/.5 78/.5 r/.5 83/.5 r/.5 81/.5 r/.5 81/.5 78/.5 76/.5 r/.5 85/1 74/.5 r/.5 83/1 76/.5 r/.5 81/.5 80/.5 81/.5 83/.5 81/.5 79/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 76/.5 r/.5 74/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 83/.5 r/.5 81/.5 r/.5 81/.5 78/.5 80/.5 r/.5 90/.5 r/.5 88/2 r/1 88/.5 r/.5 86/2 85/1.5 83/.5 81/.5 79/.5 78/.5 76/.5 74/1 74/1 74/1",
    fin: { q: 0.28, alza: 1, acordes: ACS("D D A7"), mel: "78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 78/.5 77/.5 78/.5 r/.5 83/.5 r/.5 81/.5 r/.5 81/.5 78/.5 85/1.5 83/.5 81/.5 79/.5 78/.5 76/.5 74/2" } },
  { id: "danubio", grupo: "Año nuevo", nombre: "Danubio azul", dato: "Vals de Strauss", ritmo: "vals", voz: "campana", q: 1 / 3, n: 3, alza: 1, tono: DO,
    acordes: [DO, DO, DO, DO, DO, DO, SOL7, SOL7, SOL7, SOL7, SOL7, SOL7, SOL7, SOL7, DO, DO],
    mel: "60/1 60/1 64/1 67/1 67/1 r/1 79/1 79/1 r/1 76/1 76/1 r/1 60/1 60/1 64/1 67/1 67/1 r/1 79/1 79/1 r/1 77/1 77/1 r/1 59/1 59/1 62/1 69/1 69/1 r/1 81/1 81/1 r/1 77/1 77/1 r/1 59/1 59/1 62/1 69/1 69/1 r/1 81/1 81/1 r/1 76/1 76/1 r/1",
    fin: { q: 0.28, alza: 1, acordes: [DO, DO, REm, SOL7], mel: "66/1 67/2 76/1 72/2 64/1 62/2 69/1 67/2 60/1 72/2" } },
  { id: "patines", grupo: "Año nuevo", nombre: "Los patinadores", dato: "Vals de Waldteufel", ritmo: "vals", voz: "violin", q: 0.25, n: 3, alza: 0, tono: AC("G"),
    acordes: ACS("G G D7 D7 D7 D7 G G Em Em Am Am D7 D7 G D7"),
    mel: "71/3 74/2 76/1 76/6 72/3 76/2 78/1 78/6 81/3 79/2 71/1 74/3 72/2 71/1 71/3 69/3 67/1 76/1 74/1 72/1 71/1 69/1",
    fin: { q: 0.2, alza: 0, acordes: ACS("Em Em Am Am D7 D7"), mel: "81/3 79/2 71/1 74/3 72/2 71/1 71/3 69/3 67/2" } },
  { id: "galan", grupo: "Año nuevo", nombre: "Nos Galan", dato: "Nochevieja en Gales, siglo XVIII", ritmo: "polka", voz: "campana", q: 1 / 3, n: 4, alza: 0, tono: DO,
    acordes: [DO, DO, [SOL, DO], [SOL, DO], SOL, [DO, SOL], [DO, RE], [RE, SOL]],
    mel: "79/1.5 77/.5 76/1 74/1 72/1 74/1 76/1 72/1 74/.5 76/.5 77/.5 74/.5 76/1.5 74/.5 72/1 71/1 72/2 74/1.5 76/.5 77/1 74/1 76/1.5 77/.5 79/1 74/1 76/.5 78/.5 79/1 81/.5 83/.5 84/1 83/1 81/1 79/2",
    fin: { q: 0.25, alza: 0, acordes: [DO, DO, [FA, DO], [SOL, SOL]], mel: "79/1.5 77/.5 76/1 74/1 72/1 74/1 76/1 72/1 81/.5 81/.5 81/.5 81/.5 79/1.5 77/.5 76/1 74/1 72/2" } },
  { id: "navidad", grupo: "Navidad", nombre: "Navideñas", dato: "Jingle Bells y feliz año" },
  { id: "noche", grupo: "Navidad", nombre: "Noche de paz", dato: "Villancico de 1818", ritmo: "vals", voz: "campana", q: 0.25, n: 3, alza: 0, tono: AC("C"),
    acordes: ACS("C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C"),
    mel: "67/1.5 69/.5 67/1 64/3 67/1.5 69/.5 67/1 64/3 74/2 74/1 71/3 72/2 72/1 67/3 69/2 69/1 72/1.5 71/.5 69/1 67/1.5 69/.5 67/1 64/3 69/2 69/1 72/1.5 71/.5 69/1 67/1.5 69/.5 67/1 64/3 74/2 74/1 77/1.5 74/.5 71/1 72/3 76/3 72/1 67/1 64/1 67/1.5 65/.5 62/1 60/3 60/3",
    fin: { q: 0.2, alza: 0, acordes: ACS("G7 G7 C C C G7"), mel: "74/2 74/1 77/1.5 74/.5 71/1 72/3 76/3 72/1 67/1 64/1 67/1.5 65/.5 62/1 60/2" } },
  { id: "mundo", grupo: "Navidad", nombre: "Al mundo paz", dato: "Joy to the World", ritmo: "polka", voz: "campana", q: 0.25, n: 4, alza: 0, tono: AC("C"),
    acordes: ACS("C C C-G7 C F G7 C C C C C C C G7 G7 C-F C C-G7 C"),
    mel: "72/2 71/1.5 69/.5 67/3 65/1 64/2 62/2 60/3 67/1 69/3 69/1 71/3 71/1 72/3 72/1 72/1 71/1 69/1 67/1 67/1.5 65/.5 64/1 72/1 72/1 71/1 69/1 67/1 67/1.5 65/.5 64/1 64/1 64/1 64/1 64/1 64/.5 65/.5 67/3 65/.5 64/.5 62/1 62/1 62/1 62/.5 64/.5 65/3 64/.5 62/.5 60/1 72/2 69/1 67/1.5 65/.5 64/1 65/1 64/2 62/2 60/4",
    fin: { q: 0.28, alza: 0, acordes: ACS("C-F C C-G7"), mel: "60/1 72/2 69/1 67/1.5 65/.5 64/1 65/1 64/2 62/2 60/2" } },
];
const cancionDe = (id) => CANCIONES.find((c) => c.id === id) || CANCIONES.find((c) => c.id === "navidad");
const leerMel = (m) => { let b = 0; const l = m.split(" ").map((x) => { const [n, d] = x.split("/"), q = [b, n === "r" ? 0 : +n, +d]; b += +d; return q; }); return { notas: l.filter((n) => n[1]), largo: b }; };
const acordeon = (p, t, m, dur, v, l = 0) => { const f = nota(m); let a = 0, b = 0; p.poner(t, dur + 0.06, v, l, (u) => { a += f / HZ; b += (f * 1.006) / HZ; const e = Math.min(1, u * 60) * (u > dur ? 1 - (u - dur) / 0.06 : 1); let s = 0; for (const [k, w] of [[1, 0.7], [2, 0.55], [3, 0.5], [4, 0.26], [5, 0.24], [7, 0.12]]) s += w * (Math.sin(TAU * a * k) + 0.7 * Math.sin(TAU * b * k)); return s * 0.32 * e; }); };
// Voz hecha con armónicos: ataque en segundos, vibrado, y cuánto pesa cada uno.
const soplo = (pesos, ataque, vibra, desafina = 0) => (p, t, m, dur, v, l = 0) => { const f = nota(m); let a = 0, b = 0; p.poner(t, dur + 0.07, v, l, (u) => { const w = 1 + vibra * Math.sin(TAU * 5.4 * u) * Math.min(1, u * 5); a += (f * w) / HZ; const e = Math.min(1, u / ataque) * (u > dur ? 1 - (u - dur) / 0.07 : 1); let s = 0; for (const [k, g] of pesos) s += g * Math.sin(TAU * a * k); if (desafina) { b += (f * desafina) / HZ; for (const [k, g] of pesos) s += g * Math.sin(TAU * b * k); s *= 0.6; } return s * e; }); };
const clarinete = soplo([[1, 0.75], [2, 0.06], [3, 0.42], [5, 0.24], [7, 0.12], [9, 0.05]], 0.018, 0.004);
const sax = soplo([[1, 0.5], [2, 0.5], [3, 0.38], [4, 0.26], [5, 0.17], [6, 0.13], [7, 0.08]], 0.02, 0.007);
const violin = soplo([[1, 0.55], [2, 0.36], [3, 0.28], [4, 0.2], [5, 0.16], [6, 0.1], [8, 0.06]], 0.05, 0.008, 1.004);
const sinte = soplo([[1, 0.6], [2, 0.32], [3, 0.24], [4, 0.17], [5, 0.13], [6, 0.1], [7, 0.08]], 0.006, 0, 1.009);
const tuba = (p, t, m, dur, v) => soplo([[1, 0.95], [2, 0.42], [3, 0.2], [4, 0.09]], 0.02, 0)(p, t, m, dur, v, 0);
const flauta = soplo([[1, 0.95], [2, 0.16], [3, 0.05]], 0.035, 0.007), silbido = soplo([[1, 1]], 0.03, 0.011);
const trombon = soplo([[1, 0.6], [2, 0.5], [3, 0.4], [4, 0.28], [5, 0.18], [6, 0.12], [7, 0.08]], 0.03, 0.005);
// Cuerda pulsada: un ruidito que da vueltas y se va apagando.
const guitarra = (p, t, m, v, l = 0, dur = 1.5) => { const N = Math.max(8, Math.round(HZ / nota(m))), r = ruido(70 + m), c = new Float32Array(N); let h = 0; for (let k = 0; k < N; k++) { h += (r() - h) * 0.5; c[k] = h; } p.poner(t, dur, v * 2.6, l, (u, k) => { const i = k % N, x = c[i]; c[i] = 0.4985 * (x + c[(i + 1) % N]); return x * Math.min(1, (dur - u) * 8); }); };
const rasgueo = (p, t, ac, v, l = 0, dur = 1.2) => [ac[0] + 12, ...ac.slice(1)].forEach((m, i) => guitarra(p, t + i * 0.012, m, v, l, dur));
const bombo = (p, t, v) => { let a = 0; p.poner(t, 0.26, v, 0, (u) => { a += (TAU * (46 + 120 * Math.exp(-u * 32))) / HZ; return Math.sin(a) * Math.exp(-u * 13); }); };
const platillo = (p, t, v, largo = 0.05, s = 3) => { const r = ruido(40 + s); let h = 0; p.poner(t, largo, v, 0.25, (u) => { const x = r(); h += (x - h) * 0.7; return (x - h) * Math.exp((-u * 4) / largo); }); };
const palmada = (p, t, v) => { const r = ruido(61); let h = 0; p.poner(t, 0.16, v, 0.05, (u) => { const x = r(); h += (x - h) * 0.45; return (x - h * 0.4) * Math.exp(-u * 26) * (u < 0.03 ? 0.4 + 0.6 * ((u * 100) % 1 < 0.5) : 1); }); };
const guiro = (p, t, largo, v) => { const r = ruido(21); let h = 0; p.poner(t, largo, v, 0.25, (u) => { const x = r(); h += (x - h) * 0.5; return (x - h) * (0.35 + 0.65 * ((u * 78) % 1 < 0.4)) * Math.sin((u / largo) * Math.PI); }); };
const tambor = (p, t, v, f = 210) => { let a = 0; p.poner(t, 0.16, v, 0.15, (u) => { a += (TAU * f * (1 + 0.35 * Math.exp(-u * 40))) / HZ; return Math.sin(a) * Math.exp(-u * 20); }); };
const cencerro = (p, t, v) => p.poner(t, 0.12, v, -0.35, (u) => (Math.sign(Math.sin(TAU * 562 * u)) + Math.sign(Math.sin(TAU * 845 * u))) * 0.4 * Math.exp(-u * 30));

function acompanar(p, t, q, c, ac) {
  const par = Array.isArray(ac[0]) ? ac : [ac, ac], en = (b) => par[b < c.n / 2 ? 0 : 1], bajoDe = (a) => (a[0] > 47 ? a[0] - 12 : a[0]);
  if (c.ritmo === "vals") {
    bajo(p, t, bajoDe(ac), 0.42); cascabel(p, t, 0.14);
    for (const b of [1, 2]) { for (const m of ac.slice(1)) marimba(p, t + b * q, m, 0.095, -0.3); caja(p, t + b * q, 0.07); cascabel(p, t + b * q, 0.09, b); if (c.palmas) palmada(p, t + b * q, 0.2); }
  } else if (c.ritmo === "cumbia") {
    for (const [b, k] of [[0, 0], [1, 7], [1.5, 12], [2, 0], [3, 7], [3.5, 12]]) bajo(p, t + b * q, bajoDe(en(b)) + (k === 12 ? 12 : k === 7 ? 7 : 0), k === 12 ? 0.22 : 0.4);
    for (let b = 0; b < 4; b++) { guiro(p, t + b * q, q * 0.42, 0.17); guiro(p, t + (b + 0.5) * q, q * 0.16, 0.13); guiro(p, t + (b + 0.75) * q, q * 0.16, 0.13); cencerro(p, t + b * q, 0.07); for (const m of en(b).slice(1)) marimba(p, t + (b + 0.5) * q, m, 0.085, -0.3); }
    tambor(p, t + q, 0.3, 190); tambor(p, t + 1.5 * q, 0.22, 260); tambor(p, t + 3 * q, 0.3, 190); tambor(p, t + 3.5 * q, 0.26, 260); tambor(p, t + 3.75 * q, 0.2, 260);
  } else if (c.ritmo === "son") { // 6/8 con rasgueo de guitarra
    const b1 = bajoDe(par[0]), b2 = bajoDe(par[1]) + (par[0] === par[1] ? 7 : 0); bajo(p, t, b1, 0.44); bajo(p, t + 3 * q, b2, 0.4);
    for (const b of [1, 2, 4, 5]) for (const [i, m] of en(b).slice(1).entries()) marimba(p, t + b * q + i * 0.008, m, b % 3 === 2 ? 0.1 : 0.075, -0.3);
    for (const b of [2, 5]) caja(p, t + b * q, 0.12); for (let b = 0; b < 6; b++) cascabel(p, t + b * q, b % 3 ? 0.05 : 0.1, b);
  } else if (c.ritmo === "banda") { // tuba, tarola y platillos
    tuba(p, t, bajoDe(par[0]), q * 1.1, 0.34); tuba(p, t + 2 * q, bajoDe(par[1]) + (par[0] === par[1] ? 7 : 0), q * 1.1, 0.3); bombo(p, t, 0.4); bombo(p, t + 2 * q, 0.34);
    for (const b of [1, 3]) { for (const m of en(b).slice(1)) trompeta(p, t + b * q, m, q * 0.35, 0.028, -0.35); caja(p, t + b * q, 0.24); platillo(p, t + b * q, 0.13, 0.07); }
    for (const [b, v] of [[0.5, 0.07], [1.5, 0.09], [2.5, 0.07], [3.5, 0.13], [3.75, 0.13]]) caja(p, t + b * q, v);
  } else if (c.ritmo === "merengue") {
    for (const b of [0, 1, 2, 3]) { bajo(p, t + b * q, bajoDe(en(b)) + [0, 7, 0, 7][b], 0.36); bombo(p, t + b * q, 0.2); guiro(p, t + b * q, q * 0.4, 0.2); guiro(p, t + (b + 0.5) * q, q * 0.18, 0.15); guiro(p, t + (b + 0.75) * q, q * 0.18, 0.15); for (const m of en(b).slice(1)) marimba(p, t + (b + 0.5) * q, m + 12, 0.055, -0.3); }
    for (const [b, f] of [[1, 230], [1.5, 230], [3, 230], [3.25, 260], [3.5, 230], [3.75, 170]]) tambor(p, t + b * q, 0.24, f);
  } else if (c.ritmo === "salsa") {
    bajo(p, t, bajoDe(par[0]), 0.32); bajo(p, t + 1.5 * q, bajoDe(par[0]) + 7, 0.42); bajo(p, t + 3 * q, bajoDe(par[1]) + 12, 0.38);
    for (const b of [0, 1, 1.5, 2.5, 3.5]) { const a = en(b); marimba(p, t + b * q, a[1] + 12, 0.09, -0.35); marimba(p, t + b * q, a[2] + 12, 0.075, -0.2); marimba(p, t + b * q, a[3], 0.09, -0.35); }
    for (let b = 0; b < 4; b++) cencerro(p, t + b * q, b % 2 ? 0.05 : 0.09); for (let i = 0; i < 8; i++) platillo(p, t + i * q * 0.5, i % 2 ? 0.07 : 0.11, 0.04, i);
    for (const [b, f] of [[1, 330], [3, 200], [3.5, 200]]) tambor(p, t + b * q, 0.3, f);
  } else if (c.ritmo === "regueton") { // bombo parejo y la caja en el "tum-pa-tum-pa"
    for (let b = 0; b < 4; b++) { bombo(p, t + b * q, 0.5); platillo(p, t + b * q, 0.07, 0.04, b); platillo(p, t + (b + 0.5) * q, 0.1, 0.05, b); }
    for (const [b, v] of [[0.75, 0.3], [1.5, 0.36], [2.75, 0.3], [3.5, 0.36]]) { caja(p, t + b * q, v); palmada(p, t + b * q, v * 0.45); }
    for (const [b, l] of [[0, 0.7], [0.75, 0.6], [1.5, 0.45], [2, 0.7], [2.75, 0.6], [3.5, 0.4]]) tuba(p, t + b * q, bajoDe(en(b)), l * q, 0.22);
    for (const b of [0.5, 1.5, 2.5, 3.5]) for (const m of en(b).slice(1)) marimba(p, t + b * q, m, 0.075, b % 2 > 1 ? 0.35 : -0.35);
  } else if (c.ritmo === "disco") {
    for (let b = 0; b < 4; b++) { bombo(p, t + b * q, 0.58); platillo(p, t + (b + 0.5) * q, 0.24, 0.13, b); for (const x of [0.25, 0.75]) platillo(p, t + (b + x) * q, 0.07, 0.03, b); bajo(p, t + b * q, bajoDe(en(b)), 0.34); bajo(p, t + (b + 0.5) * q, bajoDe(en(b)) + 12, 0.3); }
    for (const b of [1, 3]) { palmada(p, t + b * q, 0.36); caja(p, t + b * q, 0.2); } for (const b of [0.75, 1.5, 2.75, 3.5]) for (const m of en(b).slice(1)) guitarra(p, t + b * q, m + 12, 0.07, -0.4, 0.22);
  } else if (c.ritmo === "chacha") {
    for (const b of [0, 2]) { guiro(p, t + b * q, q * 0.8, 0.2); guiro(p, t + (b + 1) * q, q * 0.3, 0.17); guiro(p, t + (b + 1.5) * q, q * 0.3, 0.17); }
    for (let b = 0; b < 4; b++) cencerro(p, t + b * q, 0.08); for (const [b, f] of [[1, 330], [3, 220], [3.5, 220]]) tambor(p, t + b * q, 0.3, f);
    bajo(p, t, bajoDe(par[0]), 0.42); bajo(p, t + 1.5 * q, bajoDe(par[0]) + 7, 0.3); bajo(p, t + 2 * q, bajoDe(par[1]), 0.4); bajo(p, t + 3 * q, bajoDe(par[1]) + 7, 0.34);
    for (const b of [0.5, 1.5, 2.5, 3.5]) for (const m of en(b).slice(1)) marimba(p, t + b * q, m + 12, 0.075, -0.3);
  } else if (c.ritmo === "bachata") {
    for (let i = 0; i < 8; i++) { tambor(p, t + i * q * 0.5, i % 2 ? 0.1 : 0.17, i === 6 ? 180 : 420); guiro(p, t + i * q * 0.5, q * 0.2, i % 2 ? 0.09 : 0.14); guitarra(p, t + i * q * 0.5, en(i * 0.5)[1 + [0, 1, 2, 1][i % 4]], 0.1, -0.35, 0.7); }
    tambor(p, t + 3 * q, 0.36, 170); bajo(p, t, bajoDe(par[0]), 0.44); bajo(p, t + 2 * q, bajoDe(par[1]) + 7, 0.34); bajo(p, t + 3 * q, bajoDe(par[1]), 0.42);
  } else if (c.ritmo === "ska") {
    for (let b = 0; b < 4; b++) { bajo(p, t + b * q, bajoDe(en(b)) + [0, 4, 7, 9][b], 0.4); platillo(p, t + b * q, 0.08, 0.04, b); platillo(p, t + (b + 0.5) * q, 0.13, 0.06, b); for (const m of en(b).slice(1)) { guitarra(p, t + (b + 0.5) * q, m + 12, 0.11, -0.3, 0.16); marimba(p, t + (b + 0.5) * q, m, 0.08, 0.3); } }
    bombo(p, t, 0.42); bombo(p, t + 2 * q, 0.42); for (const b of [1, 3]) caja(p, t + b * q, 0.32);
  } else if (c.ritmo === "tumbado") { // tres por cuatro con requinto y tuba
    tuba(p, t, bajoDe(ac), q * 0.8, 0.4); tuba(p, t + 1.5 * q, bajoDe(ac) + 7, q * 0.4, 0.26); tuba(p, t + 2 * q, bajoDe(ac) + 12, q * 0.7, 0.3);
    for (let i = 0; i < 6; i++) guitarra(p, t + i * q * 0.5, ac[1 + [0, 1, 2, 1, 2, 1][i]] + (i === 4 ? 12 : 0), 0.13, i % 2 ? 0.35 : -0.35, 0.8);
    for (const b of [1, 2]) rasgueo(p, t + b * q, ac, 0.06, 0.1, 0.3);
  } else if (c.ritmo === "guitarra") { // tranquila: dedos y nada más
    guitarra(p, t, ac[0] + 12, 0.26, -0.1, 2.2); guitarra(p, t + 2 * q, ac[0] + 19, 0.17, -0.1, 1.6);
    for (let i = 1; i < 8; i++) guitarra(p, t + i * q * 0.5, ac[1 + [0, 0, 1, 2, 1, 0, 1, 2][i]], i % 2 ? 0.12 : 0.15, i % 2 ? -0.4 : -0.15, 1.6);
    cascabel(p, t + q, 0.03, 1); cascabel(p, t + 3 * q, 0.04, 3);
  } else if (c.ritmo === "sonora") { // piano, clave, bongó y bajo que se adelanta
    bajo(p, t, bajoDe(par[0]), 0.4); bajo(p, t + 1.5 * q, bajoDe(par[0]) + 7, 0.34); bajo(p, t + 2 * q, bajoDe(par[1]), 0.3); bajo(p, t + 3.5 * q, bajoDe(par[1]) + 12, 0.32);
    for (const b of [0.5, 1, 2, 2.5, 3.5]) { const a = en(b); campana(p, t + b * q, a[1], 0.055, -0.4); marimba(p, t + b * q, a[2] + 12, 0.08, -0.3); marimba(p, t + b * q, a[3], 0.08, -0.15); }
    for (const b of [0, 1.5, 3]) tambor(p, t + b * q, 0.15, 1150); for (let i = 0; i < 8; i++) { tambor(p, t + i * q * 0.5, i % 4 === 2 ? 0.2 : 0.09, i === 7 ? 260 : 430); platillo(p, t + i * q * 0.5, i % 2 ? 0.11 : 0.07, 0.05, i); }
    tambor(p, t + 3 * q, 0.3, 200); tambor(p, t + 3.5 * q, 0.24, 200); bombo(p, t + 1.5 * q, 0.2);
  } else if (c.ritmo === "gaita") { // 6/8 zuliano: furro, tambora, charrasca y cuatro
    const b1 = bajoDe(par[0]), b2 = bajoDe(par[1]) + (par[0] === par[1] ? 7 : 0); tuba(p, t, b1, q * 1.6, 0.34); tuba(p, t + 2 * q, b1 + 12, q * 0.7, 0.14); tuba(p, t + 3 * q, b2, q * 1.6, 0.3); bombo(p, t, 0.36); bombo(p, t + 3 * q, 0.26);
    for (const [b, f, v] of [[1, 300, 0.16], [2, 170, 0.3], [4, 300, 0.16], [5, 170, 0.3]]) tambor(p, t + b * q, v, f);
    for (let b = 0; b < 6; b++) guiro(p, t + b * q, q * (b % 3 ? 0.35 : 0.8), b % 3 ? 0.12 : 0.18);
    for (const b of [0, 2, 3, 5]) rasgueo(p, t + b * q, en(b), b % 3 ? 0.075 : 0.055, -0.3, 0.22); cascabel(p, t + 2 * q, 0.06, 2); cascabel(p, t + 5 * q, 0.06, 5);
  } else if (c.ritmo === "balada") { // despacito: piano, cuerdas y batería suave
    bajo(p, t, bajoDe(par[0]), 0.42); bajo(p, t + 1.5 * q, bajoDe(par[0]) + 7, 0.2); bajo(p, t + 2 * q, bajoDe(par[1]), 0.36);
    for (let i = 0; i < 8; i++) { const a = en(i * 0.5); campana(p, t + i * q * 0.5, a[1 + [0, 1, 2, 1][i % 4]], i % 4 ? 0.1 : 0.13, -0.25); platillo(p, t + i * q * 0.5, i % 2 ? 0.04 : 0.06, 0.05, i); }
    for (const b of [0, 2]) for (const m of en(b).slice(1)) violin(p, t + b * q, m, q * 1.95, 0.022, b ? 0.35 : -0.35);
    bombo(p, t, 0.34); bombo(p, t + 2 * q, 0.26); bombo(p, t + 2.5 * q, 0.16); caja(p, t + q, 0.13); caja(p, t + 3 * q, 0.13);
  } else if (c.ritmo === "bolero") { // guitarra, maracas y bongó quedito
    bajo(p, t, bajoDe(par[0]), 0.4); bajo(p, t + 2 * q, bajoDe(par[1]), 0.3); bajo(p, t + 3 * q, bajoDe(par[1]) + 7, 0.26);
    for (let i = 0; i < 8; i++) { const a = en(i * 0.5); guitarra(p, t + i * q * 0.5, a[1 + [0, 1, 2, 1, 2, 1, 2, 1][i]], i % 2 ? 0.1 : 0.13, -0.35, 0.9); platillo(p, t + i * q * 0.5, i % 2 ? 0.05 : 0.08, 0.05, i); }
    for (const [b, f, v] of [[1, 380, 0.12], [1.5, 380, 0.09], [3, 240, 0.17], [3.5, 240, 0.12]]) tambor(p, t + b * q, v, f);
  } else if (c.ritmo === "rock") {
    for (let i = 0; i < 8; i++) { bajo(p, t + i * q * 0.5, bajoDe(ac) + [0, 0, 4, 4, 7, 7, 9, 7][i], i % 2 ? 0.26 : 0.4); platillo(p, t + i * q * 0.5, i % 2 ? 0.07 : 0.12, 0.05, i); }
    bombo(p, t, 0.5); bombo(p, t + 2 * q, 0.5); bombo(p, t + 2.5 * q, 0.34); for (const b of [1, 3]) { caja(p, t + b * q, 0.36); palmada(p, t + b * q, 0.16); for (const m of ac.slice(1)) marimba(p, t + b * q, m + 12, 0.06, -0.3); }
  } else if (c.ritmo === "electro") {
    for (let b = 0; b < 4; b++) { bombo(p, t + b * q, 0.62); platillo(p, t + (b + 0.5) * q, 0.2, 0.09, b); for (const x of [0.5, 0.75]) sinte(p, t + (b + x) * q, bajoDe(en(b)) + (x > 0.6 ? 12 : 0), q * 0.18, 0.2, 0); for (const m of en(b).slice(1)) sinte(p, t + (b + 0.5) * q, m, q * 0.3, 0.035, b % 2 ? 0.4 : -0.4); }
    palmada(p, t + q, 0.34); palmada(p, t + 3 * q, 0.34);
  } else {
    const ac4 = c.voz === "acordeon"; bajo(p, t, bajoDe(par[0]), 0.42); bajo(p, t + 2 * q, bajoDe(par[1]) + (par[0] === par[1] ? 7 : 0), 0.36);
    for (const b of [1, 3]) { for (const m of en(b).slice(1)) marimba(p, t + b * q, m, 0.09, -0.3); caja(p, t + b * q, 0.17); }
    if (!ac4) for (let i = 0; i < 8; i++) cascabel(p, t + i * q * 0.5, i % 2 ? 0.08 : 0.17, i);
  }
}
function cantar(p, t, q, c, a, m, l) {
  const d = Math.min(l * q * 0.86, 1.1), s = segunda(a, m);
  if (c.voz === "trompetas") { trompeta(p, t, m, d, 0.13, 0.25); trompeta(p, t, s, d, 0.095, -0.25); }
  else if (c.voz === "clarinete") { clarinete(p, t, m, d, 0.2, 0.2); clarinete(p, t, s, d, 0.13, -0.25); if (l >= 1) trompeta(p, t, m, d, 0.045, 0.4); }
  else if (c.voz === "sax") { sax(p, t, m, d, 0.15, 0.1); sax(p, t, m - 12, d, 0.08, -0.2); if (l >= 1) trompeta(p, t, s, d, 0.05, 0.35); }
  else if (c.voz === "violin") { violin(p, t, m, Math.min(l * q * 0.95, 2.2), 0.15, 0.2); violin(p, t, s, Math.min(l * q * 0.95, 2.2), 0.075, -0.3); campana(p, t, m + 12, 0.07, 0); }
  else if (c.voz === "guitarra") { guitarra(p, t, m, 0.34, 0.2, Math.min(2, d + 0.7)); guitarra(p, t + 0.012, s, 0.15, -0.2, Math.min(2, d + 0.5)); if (c.ritmo === "guitarra") flauta(p, t, m, d, 0.045, 0.3); else marimba(p, t, m, 0.1, 0.2); }
  else if (c.voz === "pluma") { marimba(p, t, m, 0.2, 0.15); marimba(p, t, m + 12, 0.09, -0.3); sinte(p, t, m, Math.min(d, 0.22), 0.085, 0.1); sinte(p, t + q * 0.75, m, 0.1, 0.03, -0.5); }
  else if (c.voz === "silbido") { silbido(p, t, m + 12, d, 0.13, 0.15); silbido(p, t + q * 0.75, m + 12, d * 0.6, 0.035, -0.5); marimba(p, t, m, 0.1, -0.2); }
  else if (c.voz === "flauta") { flauta(p, t, m, d, 0.2, 0.15); flauta(p, t, s, d, 0.07, -0.3); marimba(p, t, m, 0.07, 0.1); }
  else if (c.voz === "trombon") { trombon(p, t, m - 12, d, 0.2, 0.15); trombon(p, t, s - 12, d, 0.12, -0.2); }
  else if (c.voz === "sinte") { sinte(p, t, m, d, 0.13, 0.2); sinte(p, t + q * 0.25, m + 12, d * 0.5, 0.05, -0.45); }
  else if (c.voz === "acordeon") { acordeon(p, t, m, d, 0.13, 0.15); acordeon(p, t, s, d, 0.06, -0.25); }
  else { campana(p, t, m + 12, 0.17, -0.2); trompeta(p, t, m, d, 0.11, 0.25); if (l >= 1) trompeta(p, t, s, d, 0.05, -0.3); }
}
// Toca un tramo desde t (si tiene alza, el alza suena primero) y lo repite hasta "hasta".
function tramo(p, t, c, x, hasta, desde = -9) {
  const { notas, largo } = leerMel(x.mel), q = x.q, ini = t + x.alza * q, vuelta = x.acordes.length * c.n;
  const acordeEn = (b) => { const k = Math.floor(b / c.n), ac = x.acordes[((k % x.acordes.length) + x.acordes.length) % x.acordes.length]; return Array.isArray(ac[0]) ? ac[b - k * c.n < c.n / 2 ? 0 : 1] : ac; };
  for (let k = 0; ini + k * c.n * q < hasta - 1e-6; k++) if (ini + k * c.n * q >= desde - 1e-6) acompanar(p, ini + k * c.n * q, q, c, x.acordes[k % x.acordes.length]);
  for (let v = 0; ini + v * vuelta * q < hasta; v++) for (const [b, m, l] of notas) { const u = t + (b + v * vuelta) * q; if (u < hasta - 1e-6 && u >= desde - 1e-6) cantar(p, u, q, c, acordeEn(b - x.alza), m, l); }
  return largo;
}
// Frase final: el último acorde cae justo en "f" y luego ¡tan, tan!
function cerrarCancion(p, f, c) {
  const x = c.fin, { notas, largo } = leerMel(x.mel), total = (largo - notas[notas.length - 1][2]) * x.q, t = f - total, ult = notas[notas.length - 1][1], a = c.tono, raiz = a[0] > 47 ? a[0] - 12 : a[0];
  tramo(p, t, c, { ...x, mel: x.mel.split(" ").slice(0, -1).join(" ") }, f);
  const quieta = c.ritmo === "guitarra" || c.ritmo === "bolero", golpe = (u, d, v) => { if (quieta) { rasgueo(p, u, a, 0.17 * v, 0, 1.6); guitarra(p, u, ult, 0.3, 0.1, 1.6); return; } cantar(p, u, 1, c, a, ult, d); for (const m of a.slice(1)) { trompeta(p, u, m + 12, d, 0.05 * v, 0); campana(p, u, m + 24, 0.07 * v); } bajo(p, u, raiz, 0.5); caja(p, u, 0.28); };
  golpe(f, 0.5, 1); for (let i = 0; i < 6; i++) cascabel(p, f + i * 0.08, 0.16 - i * 0.02, i); bajo(p, f + 0.52, raiz + 7, 0.4); golpe(f + 0.78, 0.3, 1.2);
  return t;
}
function cerrar(p) { // sin picos que truenen en la bocina
  for (const c of [p.i, p.d]) for (let k = 0; k < c.length; k++) c[k] = Math.tanh(c[k] * 0.95);
  const f = Math.min(p.n, HZ * (p.n > HZ ? 0.35 : 0.02)); for (let k = 0; k < f; k++) { const g = k / f; p.i[p.n - 1 - k] *= g; p.d[p.n - 1 - k] *= g; }
  return [p.i, p.d];
}

// Corneta de burla al perder: "tun, tun, tuuun", dos notas cortas y una larga que se desinfla. Melodía propia.
function burla(p, t) {
  for (const [en, dura, de, a, v] of [[0, 0.26, 57, 56.6, 0.3], [0.36, 0.26, 53, 52.6, 0.32], [0.74, 1.7, 48, 43.5, 0.36]]) {
    let f = 0; const larga = dura > 1;
    p.poner(t + en, dura, 1, 0, (u) => {
      const k = u / dura, tiembla = larga ? Math.sin(u * 2 * Math.PI * 5.2) * 0.55 * Math.min(1, u * 1.6) : 0, hz = 440 * 2 ** ((mezclar3(de - 1.3, de, u / 0.05) + (a - de) * k * k + tiembla - 69) / 12); f += (2 * Math.PI * hz) / HZ;
      const abre = larga ? 0.55 + 0.4 * Math.sin(u * 2 * Math.PI * 5.2) : Math.sin(Math.PI * Math.min(1, k * 1.15)), sobre = Math.min(1, u / 0.025) * Math.min(1, (dura - u) / (larga ? 0.35 : 0.07)); let s = 0; // la mano que abre y tapa la corneta
      for (let n = 1; n <= 9; n++) s += (Math.sin(f * n) / n ** 0.75) * Math.exp(-((n - 1 - 4 * abre) ** 2) / 11) * (n * hz < 9000 ? 1 : 0);
      return s * v * sobre * 0.75;
    });
  }
  bombo(p, t, 0.35); bombo(p, t + 0.36, 0.35); bombo(p, t + 0.74, 0.6);
}
const mezclar3 = (a, b, k) => a + (b - a) * Math.min(1, k);

// Pista completa del video. golpes: segundos en que cae cada palazo; el último la rompe. fallas: cuáles dieron al aire.
export function pistaVideo(dur, golpes, tNuevo, id, extra, fallas = []) {
  const p = new Pista(dur), mus = new Pista(dur), fin = golpes[golpes.length - 1], ciertos = golpes.filter((_, i) => !fallas[i]);
  const c = cancionDe(id), navidad = c.id === "navidad", sube = navidad ? 0 : ((c.tono[0] % 12) + 5) % 12 - 5;
  if (navidad) for (let k = 0; k < Math.ceil(fin); k++) jingle(mus, k, k); else tramo(mus, 0, c, c, fin);
  for (let k = 0; k < 9; k++) campana(mus, fin + 0.98 + k * 0.055, [72, 74, 76, 79, 81, 84, 86, 88, 91][k] + sube, 0.1, k / 6 - 0.7); // escalerita de campanas
  if (navidad) deseo(mus, fin + 1.95, 0.3, 4); else cerrarCancion(mus, fin + 4.8, c);
  // la música baja un instante en cada palazo para que el golpe se oiga por encima
  for (let k = 0; k < p.n; k++) { const t = k / HZ; let g = 0.95; for (const c of ciertos) { const u = t - c; if (c === fin && u >= 0 && t < fin + 0.95) g *= Math.max(0, 1 - u / 0.05); else if (u > -0.03 && u < 0.45) g *= u < 0 ? 0.35 : 0.35 + 0.65 * Math.min(1, Math.max(0, (u - 0.12) / 0.33)); } const u = t - fin; for (const [d, w] of CHIFLADORES) if (u > d && u < d + w + 0.4) g = Math.min(g, 0.72); // la música cede tantito al chiflador
    p.i[k] += mus.i[k] * g; p.d[k] += mus.d[k] * g; }
  golpes.forEach((t, i) => { silbo(p, t - 0.13); if (fallas[i]) return; if (i < golpes.length - 1) palazo(p, t, 0.95, 100 + i * 9, 0.9 + Math.min(i, 6) * 0.07); else romper(p, t, 555); });
  chifladores(p, fin); if (extra === "campanadas") campanadas(p, fin + 1);
  return cerrar(p);
}
const EFECTOS = {
  silbo: () => { const p = new Pista(0.15); silbo(p, 0); return cerrar(p); },
  golpe1: () => { const p = new Pista(0.7); palazo(p, 0, 0.95, 101); return cerrar(p); },
  golpe2: () => { const p = new Pista(0.7); palazo(p, 0, 0.95, 212, 1.12); return cerrar(p); },
  golpe3: () => { const p = new Pista(0.7); palazo(p, 0, 0.95, 323, 1.24); return cerrar(p); },
  romper: () => { const p = new Pista(6.4); romper(p, 0, 555); chifladores(p, 0); return cerrar(p); },
  burla: () => { const p = new Pista(2.9); burla(p, 0.02); return cerrar(p); },
  ruleta: () => { const p = new Pista(4), n = 60; for (let k = 1; k <= n; k++) { const t = 3 * (1 - Math.cbrt(1 - k / n)); if (t < 2.9) p.poner(t, 0.04, 0.3, 0, (u) => Math.sin(TAU * (k % 2 ? 1500 : 1180) * u) * Math.exp(-u * 120)); } [79, 84, 88].forEach((m, k) => campana(p, 3 + k * 0.09, m, 0.26)); return cerrar(p); }, // tic, tic, tic… y campanita al parar
  campanadas: () => { const p = new Pista(7.6); campanadas(p, 1); return cerrar(p); },
};
// Lo que suena al romperla y al escoger la canción: la melodía completa y su final.
// Va en pedazos de pocos segundos que se tocan pegados: así empieza luego y el celular no se atora.
const LARGO = 13, COLA = 3; // segundos: lo menos que dura la melodía antes del final, y lo que sigue sonando cada pedazo
export function planFiesta(id) {
  const c = cancionDe(id), navidad = c.id === "navidad", x = c.fin; let ini, fin, total;
  if (navidad) { ini = 16.05; total = ini + 7.7; }
  else { const m = leerMel(x.mel), vuelta = c.acordes.length * c.n * c.q; ini = 0.05 + c.alza * c.q + Math.ceil(LARGO / vuelta) * vuelta - x.alza * x.q; fin = ini + (m.largo - m.notas[m.notas.length - 1][2]) * x.q; total = fin + 2; }
  const cortes = [0]; for (let t = 5; t < ini - 3; t += 8) cortes.push(t);
  return { total, partes: [...cortes.map((t, i) => ({ de: t, a: cortes[i + 1] ?? ini })), { de: ini, a: total, fin: fin - ini, cierra: true }] };
}
function fiesta(id, i) {
  const c = cancionDe(id), navidad = c.id === "navidad", { total, partes } = planFiesta(id);
  if (i === undefined) { const p = new Pista(total + COLA); partes.forEach((q, k) => fiesta(id, k).forEach((x, l) => { const y = l ? p.d : p.i, o = Math.round(q.de * HZ); for (let j = 0; j < x.length && o + j < p.n; j++) y[o + j] += x[j]; })); return [p.i, p.d]; }
  const { de, a, fin, cierra } = partes[i], p = new Pista(a - de + (cierra ? 0 : COLA));
  if (cierra) { if (navidad) deseo(p, 0.32, 0.28); else cerrarCancion(p, fin, c); }
  else if (navidad) { for (let k = 0; k < 16; k++) if (k + 0.05 >= de && k + 0.05 < a) jingle(p, k + 0.05 - de, k); }
  else tramo(p, 0.05 - de, c, c, a - de, 0);
  return cerrar(p);
}
const HACER = { video: pistaVideo, efecto: (k) => EFECTOS[k](), fiesta };
export const fabricar = (tipo, args) => HACER[tipo](...args);

// El cálculo se hace aparte (en un "worker") para que la piñata no se trabe; si no se puede, aquí mismo.
let obrero, turno = 0; const pendientes = new Map();
export function pedirPista(tipo, ...args) {
  if (obrero === undefined) {
    try {
      obrero = new Worker(new URL("./sonido-obrero.js?v=18", import.meta.url), { type: "module" });
      obrero.onmessage = ({ data }) => { pendientes.get(data.n)?.ok(data.pista); pendientes.delete(data.n); };
      obrero.onerror = () => { obrero = null; for (const q of pendientes.values()) q.ok(fabricar(q.tipo, q.args)); pendientes.clear(); };
    } catch { obrero = null; }
  }
  if (!obrero) return new Promise((ok) => setTimeout(() => ok(fabricar(tipo, args)), 0));
  return new Promise((ok) => { const n = ++turno; pendientes.set(n, { ok, tipo, args }); obrero.postMessage({ n, tipo, args }); });
}

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
export class Sonido {
  constructor(prendido) { this.prendido = prendido; this.pistas = {}; this.pedidas = {}; this.vez = 0; this.sonando = []; this.ultimas = []; }
  // Los celulares solo dejan sonar después de que la persona toca la pantalla.
  despertar() {
    if (!this.prendido) return;
    try {
      if (!this.ctx || this.ctx.state === "closed") this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    } catch { this.prendido = false; }
  }
  // Al volver de otra app, la bocina a veces se queda dormida: si su reloj no avanza, se abre otra.
  async vivo() {
    for (let v = 0; v < 2; v++) {
      const c = this.ctx, t = c.currentTime; if (c.state !== "running") c.resume().catch(() => {});
      for (let i = 0; i < 25; i++) { await dormir(i ? 30 : 12); if (c.state === "running" && c.currentTime > t) return; if (c !== this.ctx) return; }
      if (v) return; this.ctx = null; c.close?.().catch(() => {}); this.despertar(); if (!this.ctx) return;
    }
  }
  preparar(cancion) { for (const k of ["silbo", "golpe1", "golpe2", "golpe3", "romper", "burla", `fiesta:${cancion}:0`]) this.traer(k); }
  traer(k) { const [t, id, i] = k.split(":"); return (this.pedidas[k] ||= (id ? pedirPista(t, id, +i) : pedirPista("efecto", t)).then((p) => (this.pistas[k] = p))); }
  // Ojo: lo ya convertido también tiene "length"; hay que preguntar si es arreglo o, a la segunda vez, truena y no suena.
  buffer(k) { const p = this.pistas[k]; if (Array.isArray(p)) { const [i, d] = p, b = this.ctx.createBuffer(2, i.length, HZ); b.copyToChannel(i, 0); b.copyToChannel(d, 1); this.pistas[k] = b; } return this.pistas[k]; }
  sonar(k, cuando) { const s = this.ctx.createBufferSource(); s.buffer = this.buffer(k); s.connect(this.ctx.destination); s.start(Math.max(cuando, this.ctx.currentTime)); return s; }
  tocar(k, espera = 0) {
    if (!this.prendido || !this.ctx) return;
    const cuando = this.ctx.currentTime + espera, ya = () => { try { if (this.ctx.currentTime < cuando + 0.25) this.sonar(k, cuando); } catch (e) { console.warn("sonido", e); } };
    if (this.pistas[k]) ya(); else this.traer(k).then(ya);
  }
  // Música: solo una a la vez. alAcabar avisa cuando termina o se calla.
  async musica(cancion, alAcabar = () => {}) {
    this.callar(); if (!this.prendido || !this.ctx) return; const vez = this.vez, { partes } = planFiesta(cancion), clave = (i) => `fiesta:${cancion}:${i}`; this.alAcabar = alAcabar;
    this.ultimas = [cancion, ...this.ultimas.filter((c) => c !== cancion)].slice(0, 3); // en memoria, solo las tres últimas
    for (const t of [this.pistas, this.pedidas]) for (const k of Object.keys(t)) if (k.startsWith("fiesta:") && !this.ultimas.includes(k.split(":")[1])) delete t[k];
    try {
      await this.traer(clave(0)); if (vez !== this.vez) return; await this.vivo(); if (vez !== this.vez) return;
      let inicio = this.ctx.currentTime + 0.05;
      for (let i = 0; i < partes.length; i++) {
        await this.traer(clave(i)); if (vez !== this.vez) return;
        inicio = Math.max(inicio, this.ctx.currentTime + 0.02 - partes[i].de); // si el celular va lento, se espera en vez de encimarse
        const s = this.sonar(clave(i), inicio + partes[i].de); this.sonando.push(s);
        if (i === partes.length - 1) s.onended = () => { if (vez === this.vez) this.callar(); };
      }
    } catch (e) { console.warn("sonido", e); if (vez === this.vez) this.callar(); }
  }
  callar() { this.vez++; for (const s of this.sonando) { s.onended = null; try { s.stop(); } catch {} } this.sonando = []; const f = this.alAcabar; this.alAcabar = null; f?.(); }
}
