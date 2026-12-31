// Arma el video: repite el juego golpe por golpe, enseña las capturas y cierra con el año nuevo y la dirección.
import { limitar, suave, rebote, lienzo } from "./base.js";
import { Escena, REVIENTA, letrero, ANCHO_ESC as W, ALTO_ESC as H } from "./escena.js?v=18";
import { pedirPista, HZ } from "./sonido.js?v=18";

const CREDITO = "Creado por Creativedition y Navi";
const CPS = 30;

// Con nombre, el letrero del principio dura más para que se alcance a leer; con más de 8 palazos van más seguidos, y con más de 12 (por las fallas) se aprietan para que el video no crezca.
export const rotulo = (golpes, i) => { const { quien, ultimo, falla } = golpes[i]; return quien ? (ultimo ? `¡La rompió ${quien}!` : falla ? `${quien}: falla` : quien) : ultimo ? "¡Se rompió!" : `Golpe ${i + 1}${falla ? ": falla" : ""}`; };

// Entre muchos jugadores puede haber decenas de palazos. En el video caben 16: el último, y aciertos y fallas repartidos en toda la partida.
const CABEN = 16;
export function escoger(golpes, fotos) {
  const rotulos = golpes.map((_, i) => rotulo(golpes, i)), n = golpes.length; if (n <= CABEN) return { golpes, fotos, rotulos };
  const todos = golpes.map((_, i) => i).slice(0, -1), si = todos.filter((i) => !golpes[i].falla), no = todos.filter((i) => golpes[i].falla), sitio = CABEN - 1;
  const cuantasNo = Math.min(no.length, Math.max(4, sitio - si.length)), parejo = (l, k) => Array.from({ length: Math.min(k, l.length) }, (_, j) => l[Math.floor(((j + 0.5) * l.length) / Math.min(k, l.length))]);
  const van = [...parejo(si, sitio - cuantasNo), ...parejo(no, cuantasNo), n - 1].sort((a, b) => a - b);
  return { golpes: van.map((i, j) => ({ ...golpes[i], callados: golpes.slice(j ? van[j - 1] + 1 : 0, i).filter((g) => !g.falla) })), fotos: van.map((i) => fotos[i]), rotulos: van.map((i) => rotulos[i]) };
}
export function tiempos(n, conNombre) {
  const entrada = conNombre ? 4 : 2.5, cada = n > 12 ? 8.25 / (n - 1) : n > 8 ? 0.75 : 1, golpes = Array.from({ length: n }, (_, i) => entrada + i * cada), fin = golpes[n - 1];
  return { golpes, entrada, cada, fin, nuevo: fin + 1.8, dur: fin + 7 };
}

// Todo lo que se ve en cada cuadro. fotos: lienzos chicos con cada captura.
export class Guion {
  constructor({ diseno, semilla, golpes, fotos, piezas, fondo, direccion, nombre, rotulos }) {
    this.rotulos = rotulos || golpes.map((_, i) => rotulo(golpes, i)); this.quien = golpes[golpes.length - 1].quien; this.nombre = nombre; this.e = new Escena(diseno, { semilla, piezas, fondo }); this.g = golpes; this.fotos = fotos; this.dir = direccion; this.T = tiempos(golpes.length, nombre); this.t = 0; this.sig = 0; this.palo = 0;
  }
  donde(g) { if (!g.en) return [g.x, g.y]; const [x, y] = this.e.mundo(...g.en); return [limitar(x, 40, 680), limitar(y, 110, 1180)]; }
  avanzar(dt) {
    let falta = dt;
    while (falta > 1e-9) {
      const h = Math.min(1 / 120, falta), { golpes, fin } = this.T; falta -= h; this.t += h;
      // el palazo cae en el mismo lugar de la piñata que en el juego, aunque aquí se esté meciendo distinto
      if (this.palo < this.g.length && this.t >= golpes[this.palo] - 0.1) { const g = this.g[this.palo++]; this.e.alzarPalo(...this.donde(g), g.lado); }
      if (this.palo > this.sig && this.e.palo) [this.e.palo.x, this.e.palo.y] = this.donde(this.g[this.sig]);
      if (this.sig < this.g.length && this.t >= golpes[this.sig]) { const o = this.g[this.sig++], [x, y] = this.donde(o), g = { ...o, x, y }; o.callados?.forEach((q) => this.e.golpeCallado(q)); if (g.falla) this.e.fallar(g); else this.e.golpear(g); }
      const u = this.t - fin - REVIENTA, vel = u > 0.04 && u < 1.2 ? 0.36 + 0.64 * suave((u - 0.7) / 0.5) : 1; // cámara lenta al romperse
      this.e.avanzar(h * vel);
    }
  }
  pintar(c) {
    const { golpes, fin, entrada, cada } = this.T, t = this.t, n = this.g.length;
    c.save(); const u = t - fin - REVIENTA, z = u > 0 && u < 1.6 ? 1 + 0.09 * Math.sin(limitar(u / 1.6, 0, 1) * Math.PI) : 1; c.translate(W / 2, 600); c.scale(z, z); c.translate(-W / 2, -600); this.e.dibujar(c); c.restore();
    const quita = entrada - 0.55; if (t < quita + 0.35) { const e = t < quita ? rebote((t - 0.12) / 0.4) : 1 - suave((t - quita) / 0.32); if (this.nombre) { letrero(c, "¡Adiós año viejo", W / 2, 985, 112, e); letrero(c, `de ${this.nombre}!`, W / 2, 1106, 104, e, "#ffc21a"); } else letrero(c, "¡Adiós año viejo!", W / 2, 1030, 116, e); }
    // capturas: destello de cámara, foto al frente y luego a la pila
    for (let i = 0; i < n - 1; i++) {
      const s = (t - golpes[i]) / cada - 0.4; if (s < 0) continue;
      if (s < 0.12) { c.fillStyle = `rgba(255,255,255,${0.75 * (1 - s / 0.12)})`; c.fillRect(0, 0, W, H); }
      const va = suave((s - 0.34) / 0.2), sube = rebote(s / 0.2), giro = (i % 2 ? 0.07 : -0.08) + va * (i % 2 ? 0.12 : -0.04), sale = t > fin ? suave((t - fin) / 0.3) : 0; if (sale >= 1) continue;
      this.foto(c, i, 360 + va * (-256 + (i % 4) * 12), 560 + va * (510 + (i % 3) * 8 + sale * 420), (0.6 + 0.4 * sube) * (1 - va * 0.68), giro);
    }
    if (this.quien && u > 1) { const t = `¡La rompió ${this.quien}!`; if (u < 2.6) letrero(c, t, W / 2, 945, 104, rebote((u - 1) / 0.4) * (1 - suave((u - 2.4) / 0.2)), "#ffc21a"); else letrero(c, t, W / 2, 178, 82, rebote((u - 2.6) / 0.4), "#ffc21a"); }
    if (u > 2.7) { // cierre: tira de fotos y dirección
      const w = Math.min(96, 640 / n); for (let i = 0; i < n; i++) { const e = rebote((u - 2.7 - i * 0.07) / 0.35); if (u - 2.7 - i * 0.07 > 0) this.foto(c, i, 360 + (i - (n - 1) / 2) * w, 868 + (i % 2) * 14, 0.31 * e, (i % 2 ? 0.07 : -0.07)); }
      const y = 1158 + (1 - rebote((u - 3) / 0.45)) * 290, alto = 206, ajustar = (t, letra, tam, max) => { let q = tam; do c.font = letra(q); while (c.measureText(t).width > max && --q > 12); };
      c.save(); c.translate(W / 2, y); c.fillStyle = "rgba(30,6,16,.35)"; c.fillRect(-330, -alto / 2 + 8, 668, alto); c.fillStyle = "#fff3d6"; c.beginPath(); c.moveTo(-334, -alto / 2); for (let k = 0; k <= 24; k++) c.lineTo(-334 + (668 * k) / 24, -alto / 2 + (k % 2 ? 6 : -1)); c.lineTo(334, alto / 2); for (let k = 24; k >= 0; k--) c.lineTo(-334 + (668 * k) / 24, alto / 2 - (k % 2 ? 6 : 0)); c.fill();
      c.textAlign = "center"; const uno = "Rompe la tuya en Adiós año viejo"; c.fillStyle = "#c20f68"; ajustar(uno, (q) => `${q}px Chicle`, 58, 628); c.fillText(uno, 0, -38);
      if (this.dir) { c.fillStyle = "#3a1026"; ajustar(this.dir, (q) => `700 ${q}px Rubik`, 40, 628); c.fillText(this.dir, 0, 14); }
      c.fillStyle = "#7a4a2e"; c.fillRect(-60, 35, 120, 2); c.fillStyle = "#3a1026"; ajustar(CREDITO, (q) => `600 ${q}px Rubik`, 28, 600); c.fillText(CREDITO, 0, 74); c.restore();
    }
  }
  foto(c, i, x, y, e, giro) {
    const f = this.fotos[i]; if (!f || e <= 0) return; c.save(); c.translate(x, y); c.rotate(giro); c.scale(e, e);
    c.fillStyle = "rgba(20,4,14,.35)"; c.fillRect(-214, -276, 444, 586); c.fillStyle = "#fffaf0"; c.fillRect(-222, -290, 444, 586); c.drawImage(f, -202, -270, 404, 485);
    c.fillStyle = this.g[i].falla ? "#b3231b" : "#3a1026"; c.textAlign = "center"; let q = 64; do c.font = `${q}px Chicle`; while (c.measureText(this.rotulos[i]).width > 410 && (q -= 2) > 24); c.fillText(this.rotulos[i], 0, 252 + q * 0.34, 414); c.restore();
  }
}

// Recorta de una captura la parte de la piñata para la foto chica (5:6).
export function fotoChica(captura) { const c = lienzo(404, 485); c.getContext("2d").drawImage(captura, 30, 170, 660, 792, 0, 0, 404, 485); return c; }

const respirar = () => new Promise((r) => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r(); }; m.port2.postMessage(0); });

// Camino 1: convierte cuadro por cuadro (rápido y parejo). Da MP4, el que aceptan WhatsApp y los demás.
async function porCuadros(guion, audio, avisar, cancelado) {
  if (typeof VideoEncoder === "undefined") throw new Error("sin VideoEncoder");
  const B = await import("mediabunny"), op = { width: W, height: H, bitrate: 4_200_000 };
  let vc = null, ac = null, mp4 = true;
  if (await B.canEncodeVideo("avc", op)) vc = "avc"; else { mp4 = false; for (const q of ["vp9", "vp8"]) if (!vc && (await B.canEncodeVideo(q, op))) vc = q; }
  if (!vc) throw new Error("sin códec de video");
  if (mp4) {
    if (!(await B.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: HZ, bitrate: 128000 }).catch(() => false))) { try { (await import("../vendor/mediabunny-aac-encoder.min.js")).registerAacEncoder(); } catch (e) { console.warn("aac", e); } }
    if (await B.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: HZ, bitrate: 128000 }).catch(() => false)) ac = "aac";
  } else if (await B.canEncodeAudio("opus", { numberOfChannels: 2, sampleRate: HZ, bitrate: 128000 }).catch(() => false)) ac = "opus";
  const c = lienzo(W, H), x = c.getContext("2d", { alpha: false }), out = new B.Output({ format: mp4 ? new B.Mp4OutputFormat({ fastStart: "in-memory" }) : new B.WebMOutputFormat(), target: new B.BufferTarget() });
  const vs = new B.CanvasSource(c, { codec: vc, bitrate: op.bitrate, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: CPS });
  let as = null; if (ac) { as = new B.AudioBufferSource({ codec: ac, bitrate: 128000 }); out.addAudioTrack(as); }
  try {
    await out.start();
    if (as) { const b = new AudioBuffer({ length: audio[0].length, numberOfChannels: 2, sampleRate: HZ }); b.copyToChannel(audio[0], 0); b.copyToChannel(audio[1], 1); await as.add(b); as.close(); }
    const n = Math.round(guion.T.dur * CPS);
    for (let k = 0; k < n; k++) { if (cancelado()) throw new Error("cancelado"); if (k) guion.avanzar(1 / CPS); guion.pintar(x); await vs.add(k / CPS, 1 / CPS); if (k % 4 === 0) { avisar(k / n); await respirar(); } }
    vs.close(); await out.finalize();
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
  return { blob: new Blob([out.target.buffer], { type: mp4 ? "video/mp4" : "video/webm" }), ext: mp4 ? "mp4" : "webm" };
}

// Camino 2: para navegadores más viejos, graba el lienzo mientras se reproduce.
async function grabando(guion, audio, avisar, cancelado) {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) throw new Error("sin grabadora");
  const tipo = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((q) => MediaRecorder.isTypeSupported(q)); if (!tipo) throw new Error("sin formato");
  const c = lienzo(W, H), x = c.getContext("2d", { alpha: false }); guion.pintar(x); const flujo = c.captureStream(CPS); let ctx = null, s = null;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]); const b = ctx.createBuffer(2, audio[0].length, HZ); b.copyToChannel(audio[0], 0); b.copyToChannel(audio[1], 1); s = ctx.createBufferSource(); s.buffer = b; const d = ctx.createMediaStreamDestination(); s.connect(d); d.stream.getAudioTracks().forEach((q) => flujo.addTrack(q)); } catch (e) { console.warn("audio", e); }
  const g = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 4_200_000 }), partes = []; g.ondataavailable = (e) => e.data.size && partes.push(e.data);
  const fin = new Promise((ok, mal) => { g.onstop = ok; g.onerror = (e) => mal(e.error || new Error("grabadora")); }); g.start(1000); s?.start();
  await new Promise((ok, mal) => { let antes = performance.now(); const paso = (ya) => { if (cancelado()) { try { g.stop(); } catch {} return mal(new Error("cancelado")); } guion.avanzar(limitar((ya - antes) / 1000, 0, 0.1)); antes = ya; guion.pintar(x); avisar(guion.t / guion.T.dur); if (guion.t >= guion.T.dur) ok(); else requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
  g.stop(); await fin; ctx?.close(); const mp4 = tipo.startsWith("video/mp4"); return { blob: new Blob(partes, { type: mp4 ? "video/mp4" : "video/webm" }), ext: mp4 ? "mp4" : "webm" };
}

export async function hacerVideo(todo, avisar = () => {}, cancelado = () => false) {
  const datos = { ...todo, ...escoger(todo.golpes, todo.fotos) };
  datos.fotos = [...datos.fotos]; for (const [i, f] of datos.fotos.entries()) if (f instanceof Blob) { try { datos.fotos[i] = fotoChica(await createImageBitmap(f)); } catch { datos.fotos[i] = null; } }
  const T = tiempos(datos.golpes.length, datos.nombre), audio = await pedirPista("video", T.dur, T.golpes, T.nuevo, datos.cancion, datos.extra, datos.golpes.map((g) => !!g.falla));
  try { return await porCuadros(new Guion(datos), audio, avisar, cancelado); }
  catch (e) { if (cancelado()) throw e; console.warn("cuadro por cuadro no se pudo:", e); return grabando(new Guion(datos), audio, avisar, cancelado); }
}
