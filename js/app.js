// Pantallas: decorar → pegarle → video para compartir.
import { lienzo, limitar, mezclar, azar, claro, oscuro, luz } from "./base.js";
import { VIEJO, NUEVO, ABIERTA, ABRE } from "./anio.js";
import { PALETAS, COLORES, FIGURAS, ESTILOS_PICO, revisarDiseno, muestraPico, muestraNumero } from "./pinata.js?v=18";
import { hacerPiezas, muestraFigura } from "./figuras.js?v=18";
import { ESTILOS_NUMERO, orillaDe } from "./numeros.js?v=18";
import { Escena, hacerFondo, ANCHO_ESC, ALTO_ESC } from "./escena.js?v=18";
import { Sonido, CANCIONES } from "./sonido.js?v=18";
import { hacerVideo, fotoChica, rotulo } from "./video.js?v=18";
import { leer, guardar, leerArchivo, guardarArchivo } from "./guardado.js";

const $ = (s) => document.querySelector(s), nuevo = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const tela = $("#lienzo"), pincel = tela.getContext("2d", { alpha: false }), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAGINA = location.origin + location.pathname.replace(/index\.html$/, ""), CORTA = PAGINA.replace(/^https?:\/\//, "").replace(/\/$/, "");
const alAzar = (a, b) => { const v = new Uint32Array(1); crypto.getRandomValues(v); return a + (v[0] % (b - a + 1)); };
// De 5 a 12 golpes: 9 de cada 10 piñatas aguantan de 5 a 9; solo 1 de cada 10, de 10 a 12.
const cuantosGolpes = () => (alAzar(1, 10) <= 9 ? alAzar(5, 9) : alAzar(10, 12));
const FALLAS = 4; // a la cuarta falla se acaba la partida
// golpes lleva todos los palazos, también los fallados (falla: true); la piñata solo se rompe con aciertos.
const partido = (d) => ({ total: cuantosGolpes(), aciertos: 0, fallas: 0, desde: performance.now() + 550, golpes: [], capturas: [], fotos: [], d: revisarDiseno(d), semilla: alAzar(1, 1e9), cancion, nombre, esperando: false, listo: false });

let diseno = revisarDiseno(leer("diseno")), modo = "editar", parte = ["todo"], cancion = CANCIONES.some((c) => c.id === leer("cancion")) ? leer("cancion") : "dale", escena, juego = null, video = null, vuelta = 0, album = [];
// El nombre es opcional y solo se guarda en este celular.
const limpio = (t) => [...String(t ?? "").replace(/[\p{C}\s]+/gu, " ").trim()].slice(0, 30).join("").trim();
let nombre = limpio(leer("nombre"));
let grupo = CANCIONES.find((c) => c.id === cancion).grupo;
const sonido = new Sonido(leer("sonido") !== false);
const nitidez = Math.min(1.5, Math.max(1, (window.devicePixelRatio || 1) * 0.6));

// ——— Cámara y dibujo ———
let cam = null, ancho = 0, alto = 0, dpr = 1;
function medir() {
  const r = $("#foro").getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); ancho = r.width; alto = r.height;
  tela.width = Math.round(ancho * dpr); tela.height = Math.round(alto * dpr);
}
function meta() { // qué parte del escenario se ve
  const lado = innerWidth >= 900;
  if (modo === "editar" && !lado) { const libre = alto - $(ABIERTA ? "#panel" : "#cerrada").offsetHeight, z = Math.min(ancho / 700, (libre - 58) / 690); return { x: 360, y: 552 - (58 + (libre - 58) / 2 - alto / 2) / z, z }; }
  const z = Math.min(ancho / 700, alto / 1200); return { x: 360, y: 640, z: Math.max(z, alto / 1800) };
}
let antes = 0;
function cuadro(ya) {
  requestAnimationFrame(cuadro);
  const dt = limitar((ya - antes) / 1000, 0, 0.05); antes = ya; if (document.hidden || !escena) return;
  if (modo === "final" && !$("#final").hidden && innerWidth < 900 && $("#final").offsetHeight > alto * 0.8) return; // tapado: no gastar pila
  const m = meta(); cam ||= m; const k = 1 - Math.exp(-dt * 7); cam = { x: mezclar(cam.x, m.x, k), y: mezclar(cam.y, m.y, k), z: mezclar(cam.z, m.z, k) };
  escena.avanzar(dt);
  if (escena.tocaFoto) { escena.tocaFoto = false; if (juego) tomarFoto(); }
  const z = cam.z * dpr; pincel.setTransform(1, 0, 0, 1, 0, 0); pincel.fillStyle = "#081a35"; pincel.fillRect(0, 0, tela.width, tela.height);
  pincel.setTransform(z, 0, 0, z, tela.width / 2 - cam.x * z, tela.height / 2 - cam.y * z); escena.dibujar(pincel);
}
const aEscenario = (e) => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left - ancho / 2) / cam.z + cam.x, (e.clientY - r.top - alto / 2) / cam.z + cam.y]; };

function rehacer() { // el diseño cambió
  const piezas = hacerPiezas(diseno, nitidez), fondo = hacerFondo(diseno);
  if (!escena) { escena = new Escena(diseno, { semilla: alAzar(1, 1e9), piezas, fondo }); escena.sinTemblor = quieto; } else escena.usar(diseno, piezas, fondo);
  const s = document.documentElement.style; s.setProperty("--p1", diseno.bola[0]); s.setProperty("--p2", diseno.bola[1]); s.setProperty("--p3", diseno.bola[2]);
}
let espera = 0;
function cambiar(d, { brinco = true } = {}) {
  diseno = revisarDiseno(d); guardar("diseno", diseno); pintarPanel(); cancelAnimationFrame(espera);
  espera = requestAnimationFrame(() => { rehacer(); if (brinco && !quieto) { escena.gv += 1.6; escena.imp = 0.12; } });
}

// ——— Panel para decorar ———
const verdad = (b, v) => b.setAttribute("aria-pressed", String(!!v));
// parte = [cuál] pinta la parte completa; [cuál, i] solo ese color.
const conPicos = () => diseno.figura === "picos";
const NOMBRE = { todo: () => "Toda", bola: () => (conPicos() ? "Bola" : "Cuerpo"), picos: () => (conPicos() ? "Picos" : "Adornos"), puntas: () => (conPicos() ? "Puntas" : "Detalles"), numeros: () => "Números", orilla: () => "Orilla" };
const DONDE = { todo: "toda la piñata", bola: "todo el cuerpo", picos: "todos los adornos", puntas: "los detalles", numeros: "todos los números", orilla: "la orilla de los números" };
const donde = ([k, i]) => (i !== undefined ? (k === "numeros" ? `solo el ${["primer", "segundo", "tercer", "cuarto"][i]} número` : `solo el color ${i + 1} de ${NOMBRE[k]().toLowerCase()}`) : conPicos() && { bola: "toda la bola", picos: "todos los picos", puntas: "las puntas" }[k] ? { bola: "toda la bola", picos: "todos los picos", puntas: "las puntas" }[k] : DONDE[k]);
const BLOQUES = [["#c-todo", [["todo", 1], ["bola", 3], ["picos", 2], ["puntas", 1], ["numeros", 1]]], ["#c-figura", [["bola", 3], ["picos", 2], ["puntas", 1]]], ["#c-numeros", [["numeros", 4], ["orilla", 1]]]];
const esTema = (p) => !diseno.orilla && JSON.stringify([p.bola, p.picos, p.puntas, Array(4).fill(p.numeros)]) === JSON.stringify([diseno.bola, diseno.picos, diseno.puntas, diseno.numeros]);
const colorDe = ([k, i]) => (k === "todo" ? diseno.bola[0] : k === "orilla" ? diseno.orilla || orillaDe(diseno.numeros[0]) : Array.isArray(diseno[k]) ? diseno[k][i || 0] : diseno[k]);
const tono = (c, t) => (luz(c) > 0.72 ? oscuro(c, t * 0.55) : claro(c, t)); // mismo color, otro tono, para que se noten los flecos
const FAMILIA = { bola: (c) => [c, tono(c, 0.42), oscuro(c, 0.26)], picos: (c) => [c, tono(c, 0.42)], numeros: (c) => Array(4).fill(c) };
function ponerColor(c, op) {
  const d = structuredClone(diseno), [k, i] = parte;
  if (k === "todo") Object.assign(d, { bola: FAMILIA.bola(c), picos: FAMILIA.picos(c), puntas: oscuro(c, 0.2), numeros: FAMILIA.numeros(luz(c) > 0.55 ? "#7a1f1a" : "#fff3d6"), orilla: null });
  else if (!FAMILIA[k]) d[k] = c; else if (i === undefined) d[k] = FAMILIA[k](c); else d[k][i] = c;
  cambiar(d, op);
}
function armarColores(caja, partes) {
  const fila = nuevo("div", { className: "partes" }), aviso = nuevo("p", { className: "que-pinto" }), colores = nuevo("div", { className: "colores" });
  for (const [k, n] of partes) {
    const t = nuevo("button", { type: "button", onclick: () => { parte = [k]; pintarPanel(); } }), s = nuevo("span"); t.dataset.todo = k;
    for (let i = 0; i < n; i++) { const b = nuevo("button", { type: "button", onclick: () => { parte = n > 1 ? [k, i] : [k]; pintarPanel(); } }, nuevo("i")); b.dataset.k = k; b.dataset.i = i; b.dataset.n = n; s.append(b); }
    const c = nuevo("div", {}, s, t); c.dataset.caja = k; fila.append(c);
  }
  COLORES.forEach((c) => { const b = nuevo("button", { type: "button", ariaLabel: "Color " + c, onclick: () => ponerColor(c) }); b.style.background = c; b.dataset.color = c; colores.append(b); });
  const otro = nuevo("input", { type: "color", ariaLabel: "Otro color" }); otro.oninput = () => ponerColor(otro.value, { brinco: false }); colores.append(nuevo("label", {}, "+", otro));
  const auto = nuevo("button", { type: "button", className: "auto", textContent: "Auto", onclick: () => cambiar({ ...diseno, orilla: null }) }); colores.append(auto);
  $(caja).append(fila, aviso, colores);
}

function armarPanel() {
  PALETAS.forEach((p) => $("#paletas").append(nuevo("button", { type: "button", onclick: () => cambiar({ ...diseno, bola: [...p.bola], picos: [...p.picos], puntas: p.puntas, numeros: Array(4).fill(p.numeros), orilla: null }) }, nuevo("i", {}, ...[...p.bola.slice(0, 2), p.picos[1], p.puntas].map((c) => { const b = nuevo("b"); b.style.background = c; return b; })), p.nombre)));
  BLOQUES.forEach((b) => armarColores(...b));
  [5, 7, 9].forEach((n) => { const b = nuevo("button", { type: "button", textContent: n + " picos", onclick: () => cambiar({ ...diseno, cantidad: n }) }); b.dataset.cuantos = n; $("#cantidad").append(b); });
  for (const [caja, lista, k] of [["#figuras", FIGURAS, "figura"], ["#estilos-pico", ESTILOS_PICO, "estiloPico"], ["#estilos-numero", ESTILOS_NUMERO, "estiloNumero"]]) lista.forEach((e) => { const b = nuevo("button", { type: "button", onclick: () => cambiar({ ...diseno, [k]: e.id }) }, nuevo("canvas"), e.nombre); b.dataset.id = e.id; $(caja).append(b); });
  for (const g of new Set(CANCIONES.map((c) => c.grupo))) { const f = nuevo("button", { type: "button", textContent: g, onclick: () => { grupo = g; pintarPanel(); $(".hojas").scrollTop = 0; verGrupo(); } }); f.dataset.grupo = g; $("#grupos").append(f); for (const c of CANCIONES.filter((q) => q.grupo === g)) { const b = nuevo("button", { type: "button", onclick: () => elegirCancion(c.id) }, nuevo("b", { textContent: c.nombre }), nuevo("small", { textContent: c.dato })); b.dataset.cancion = c.id; b.dataset.de = g; $("#canciones").append(b); } }
  const tabs = [...document.querySelectorAll("[role=tab]")];
  const abrir = (t) => {
    tabs.forEach((q) => { const si = q === t; q.setAttribute("aria-selected", si); q.tabIndex = si ? 0 : -1; $("#" + q.getAttribute("aria-controls")).hidden = !si; }); $(".hojas").scrollTop = 0; verGrupo();
    const bloque = BLOQUES.find(([c]) => $("#" + t.getAttribute("aria-controls")).contains($(c))); if (bloque && (!bloque[1].some(([k]) => k === parte[0]) || (parte[0] === "numeros" && parte.length > 1))) parte = [t.id === "t-figura" ? "picos" : bloque[1][0][0]]; pintarPanel();
  };
  tabs.forEach((t, i) => { t.onclick = () => abrir(t); t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const q = tabs[(i + d + tabs.length) % tabs.length]; q.focus(); abrir(q); } }; });
}
// Las muestras se dibujan de una en una para no trabar el celular, y solo si algo cambió.
let turnoMuestras = 0;
async function pintarMuestras() {
  const yo = ++turnoMuestras, col = JSON.stringify([diseno.bola, diseno.picos, diseno.puntas, diseno.numeros, diseno.orilla]);
  for (const [caja, f, llave] of [["#figuras", muestraFigura, col + diseno.estiloPico + diseno.cantidad + diseno.estiloNumero], ["#estilos-pico", muestraPico, col], ["#estilos-numero", muestraNumero, col]]) {
    if (!$(caja).offsetParent && $(caja).closest("[hidden]")) continue;
    for (const b of $(caja).children) {
      const t = b.firstChild; if (t.dataset.llave === llave) continue; await new Promise((ok) => setTimeout(ok, 0)); if (yo !== turnoMuestras) return;
      const w = t.clientWidth || 100, h = t.clientHeight || 60; t.width = w * 2; t.height = h * 2; const x = t.getContext("2d"); x.scale(2, 2); f(x, w, h, diseno, b.dataset.id); t.dataset.llave = llave;
    }
  }
}
// Deja a la vista el botón del tipo de música elegido; la fila se recorre con el dedo.
const verGrupo = () => { const f = $("#grupos"), b = $("#grupos [aria-pressed=true]"); if (b) f.scrollLeft = b.offsetLeft - f.offsetLeft - (f.clientWidth - b.offsetWidth) / 2; };
let oyendo = null;
function elegirCancion(id) {
  cancion = id; guardar("cancion", id); oyendo = null; sonido.despertar(); // tocarla siempre la pone desde el principio; para callarla está el botón de parar
  if (!sonido.prendido) recado("Quedó elegida. Prende el sonido para oírla."); else { sonido.musica(id, () => { if (oyendo === id) { oyendo = null; pintarPanel(); } }); oyendo = id; }
  pintarPanel();
}
function pintarPanel() {
  [...$("#paletas").children].forEach((b, i) => verdad(b, esTema(PALETAS[i])));
  document.querySelectorAll("[data-k]").forEach((b) => {
    const { k, i, n } = b.dataset, junto = k === "todo" ? [...diseno.bola, ...diseno.picos, diseno.puntas] : k === "numeros" && n === "1" ? diseno.numeros : null;
    b.firstChild.style.background = junto && new Set(junto).size > 1 ? `conic-gradient(${junto.join(",")})` : colorDe([k, +i]); verdad(b, k === parte[0] && (parte[1] === undefined || +i === parte[1])); b.ariaLabel = n > 1 ? `Pintar ${donde([k, +i])}` : `Pintar ${donde([k])}`;
  });
  document.querySelectorAll("[data-caja]").forEach((b) => b.classList.toggle("elegida", b.dataset.caja === parte[0]));
  document.querySelectorAll("[data-todo]").forEach((b) => { b.textContent = NOMBRE[b.dataset.todo](); verdad(b, b.dataset.todo === parte[0] && parte[1] === undefined); });
  document.querySelectorAll(".que-pinto").forEach((p) => { p.textContent = "El color pinta " + donde(parte) + "."; }); document.querySelectorAll(".auto").forEach((b) => { b.hidden = parte[0] !== "orilla"; verdad(b, !diseno.orilla); });
  const c = colorDe(parte); document.querySelectorAll("[data-color]").forEach((b) => verdad(b, b.dataset.color === c)); document.querySelectorAll(".colores input").forEach((q) => { q.value = c; });
  document.querySelectorAll("[data-cuantos]").forEach((b) => verdad(b, +b.dataset.cuantos === diseno.cantidad)); $("#solo-picos").hidden = !conPicos();
  for (const [caja, k] of [["#figuras", "figura"], ["#estilos-pico", "estiloPico"], ["#estilos-numero", "estiloNumero"]]) for (const b of $(caja).children) verdad(b, b.dataset.id === diseno[k]);
  document.querySelectorAll("[data-grupo]").forEach((b) => verdad(b, b.dataset.grupo === grupo));
  document.querySelectorAll("[data-cancion]").forEach((b) => { b.hidden = b.dataset.de !== grupo && b.dataset.cancion !== "dale"; verdad(b, b.dataset.cancion === cancion); b.classList.toggle("sonando", b.dataset.cancion === oyendo); }); $("#parar").hidden = !oyendo;
  pintarMuestras();
}
function sorpresa() {
  const r = azar(alAzar(1, 1e9)), p = r.uno(PALETAS), q = r.uno(PALETAS), otro = (l, v) => r.uno(l.filter((e) => e !== v)); sonido.despertar(); sonido.tocar("silbo");
  cambiar({ bola: [...p.bola], picos: r() < 0.5 ? [...p.picos] : [...q.picos], puntas: r() < 0.5 ? p.puntas : q.puntas, numeros: Array(4).fill(p.numeros), orilla: null, figura: otro(FIGURAS.map((e) => e.id), diseno.figura), estiloPico: otro(ESTILOS_PICO.map((e) => e.id), diseno.estiloPico), estiloNumero: otro(ESTILOS_NUMERO.map((e) => e.id), diseno.estiloNumero), cantidad: r.uno([5, 7, 7, 9]) });
}

// ——— Jugar ———
let relojPista = 0;
function pista(t, seg = 0) { const p = $("#pista"); clearTimeout(relojPista); p.textContent = t; p.classList.toggle("ver", !!t); if (seg) relojPista = setTimeout(() => p.classList.remove("ver"), seg * 1000); }
function ponerModo(m) { modo = document.body.dataset.modo = m; $("#turno").hidden = true; if (m !== "jugar") { pista(""); vela?.release?.().catch(() => {}); vela = null; } }
function empezar(equipo = null) {
  if (!ABIERTA) return; if (!Array.isArray(equipo)) equipo = null;
  vuelta++; sonido.despertar(); sonido.callar(); sonido.preparar(cancion); if (escena.p.sonido) sonido.traer(escena.p.sonido); $("#recado").classList.remove("ver"); $("#final").hidden = true; $("#video").pause(); $("#tira").replaceChildren();
  juego = partido(diseno); if (equipo) Object.assign(juego, { equipo, fallos: equipo.map(() => 0), castigo: equipo.map(() => false), brincados: [], turno: 0, total: golpesDeEquipo(equipo.length), quedan: 0, esperando: true }); escena.ritmo = equipo ? Math.min(1, 12 / juego.total) : 1; if (equipo) sonido.traer("ruleta"); document.body.classList.toggle("en-equipo", !!equipo); escena.semilla = juego.semilla; escena.t = 0; escena.reiniciar(); ponerModo("jugar"); pintarMarcador(); if (equipo) return verOrden(juego); pista(`¡Tócala para pegarle!\nCon ${FALLAS} fallas se acaba`); $("#pegar").focus({ preventScroll: true });
}
function pegar(x, y) {
  if (modo !== "jugar" || !juego || juego.esperando || juego.listo || document.hidden || performance.now() < juego.desde) return;
  juego.esperando = true; sonido.despertar();
  const dio = escena.toca(x, y), c = escena.centro(), lado = x < c.x ? 1 : -1, este = juego, quien = este.equipo?.[este.turno]; escena.alzarPalo(x, y, lado); sonido.tocar("silbo");
  if (!dio) {
    setTimeout(() => {
      if (juego !== este || modo !== "jugar") return;
      const g = { x, y, lado, falla: true, en: escena.aLocal(x, y), quien }; este.golpes.push(g); este.fallas++;
      if (quien) { // entre varios nadie queda fuera: al segundo fallo pierde su siguiente turno y su cuenta vuelve a cero
        const i = este.turno, dos = ++este.fallos[i] >= FALLOS; este.quedan--; if (dos) { este.fallos[i] = 0; este.castigo[i] = true; este.quedan = 0; } escena.fallar(g); pintarMarcador(); sonido.tocar("burla", 0.4);
        pista(dos ? `¡2 fallos! ${quien}\npierde 1 turno` : `¡Falló ${quien}!${este.quedan ? `\n${leQuedan(este.quedan)}` : ""}`, este.quedan ? 1.6 : 2.4); if (este.quedan) setTimeout(() => { este.esperando = false; }, 900); else setTimeout(() => siguiente(este), 2500); return;
      }
      este.listo = este.fallas >= FALLAS; escena.fallar(g); pintarMarcador();
      const faltan = FALLAS - este.fallas; pista(faltan > 1 ? `Te quedan ${faltan} fallas` : faltan ? "¡Cuidado! Otra falla y se acaba" : `¡${FALLAS} fallas! Se acabó`, faltan ? 1.4 : 0);
      if (este.listo) perder(este); else setTimeout(() => { este.esperando = false; }, 560); // un toque doble sin querer no cuenta
    }, 100);
    return;
  }
  const n = este.aciertos + 1, ultimo = n >= este.total; sonido.tocar(ultimo ? "romper" : "golpe" + (1 + ((n - 1) % 3)), 0.1); if (ultimo && escena.p.sonido) sonido.tocar(escena.p.sonido, 0.1);
  setTimeout(() => {
    if (juego !== este || modo !== "jugar") return;
    const g = escena.planearGolpe(x, y, ultimo); g.en = escena.aLocal(x, y); g.lado = lado; g.quien = quien; este.golpes.push(g); este.aciertos = n; este.listo = ultimo; if (quien) este.quedan--; escena.golpear(g); pintarMarcador(); pista(""); navigator.vibrate?.(ultimo ? [60, 260, 220] : 45);
    if (ultimo) terminar(este); else if (quien && !este.quedan) setTimeout(() => siguiente(este), 1700); else setTimeout(() => { este.esperando = false; }, quien ? 650 : 430);
  }, 100);
}
function tomarFoto() { // se toma sola a la mitad de cada golpe
  const este = juego, n = este.fotos.length, c = lienzo(ANCHO_ESC, ALTO_ESC); escena.dibujar(c.getContext("2d"), {}); este.fotos.push(n < 16 ? fotoChica(c) : null); // en partidas largas, las demás se sacan de la captura al armar el video
  c.toBlob((b) => { if (!b) return; const g = este.golpes[n], t = rotulo(este.golpes, n); este.capturas[n] = { b, t }; if (juego !== este) return; $("#tira").append(nuevo("li", { className: g.falla ? "falla" : "" }, nuevo("img", { src: URL.createObjectURL(b), alt: t }))); if (este.equipo && $("#tira").children.length > 10) $("#tira").firstChild.remove(); este.trasFoto?.(); }, "image/jpeg", 0.88);
}
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ——— Piñata compartida: de 3 a 10 personas se van pasando el mismo celular ———
const MINIMO = 3, MAXIMO = 10, FALLOS = 2;
// Quién sigue, a quién se brinca por castigo y qué castigos quedan pendientes.
function proximo(j) { const castigo = [...j.castigo], brinca = []; let i = j.turno; for (;;) { i = (i + 1) % castigo.length; if (!castigo[i]) return { i, castigo, brinca }; castigo[i] = false; brinca.push(j.equipo[i]); } }
// Se rompe con (jugadores + 3) × POR a (jugadores + 8) × POR aciertos; mientras más alto, menos seguido sale.
const POR = 3; // para partidas más largas o más cortas, basta cambiar este número
function golpesDeEquipo(n) { let r = alAzar(1, 100), k = 3; for (const p of [25, 25, 25, 13, 8, 4]) { if (r <= p) break; r -= p; k++; } k = Math.min(k, 8); return (n + k) * POR - (k > 3 ? alAzar(0, POR - 1) : 0); }
const barajar = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = alAzar(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const corto = (t) => [...limpio(t)].slice(0, 18).join("").trim();
// Dos personas con el mismo nombre: la segunda sale como "Ana 2".
function sinRepetir(l) { const ya = new Set(); return l.map((t) => { let q = t, k = 2; while (ya.has(q.toLocaleLowerCase("es"))) q = `${t} ${k++}`; ya.add(q.toLocaleLowerCase("es")); return q; }); }
let equipo = null; const guardados = leer("jugadores"); let jugadores = (Array.isArray(guardados) ? guardados : []).map(corto).filter(Boolean).slice(0, MAXIMO);

const cajas = () => [...document.querySelectorAll("#lista-jugadores input")];
function juntar() { jugadores = cajas().map((c) => corto(c.value)).filter(Boolean); guardar("jugadores", jugadores); }
function revisarLista() {
  const l = cajas(), n = l.filter((c) => corto(c.value)).length; l.forEach((c, i) => { c.placeholder = `Jugador ${i + 1}`; c.setAttribute("aria-label", `Nombre del jugador ${i + 1}`); });
  document.querySelectorAll("#lista-jugadores button").forEach((b) => { b.hidden = l.length <= MINIMO; }); $("#otro-jugador").hidden = l.length >= MAXIMO;
  $("#faltan").textContent = n < MINIMO ? (n === MINIMO - 1 ? "Falta 1 nombre para empezar." : `Faltan ${MINIMO - n} nombres para empezar.`) : `Son ${n} jugadores. El orden sale al azar.`; $("#sortear").disabled = n < MINIMO;
}
function agregarCaja(valor = "", foco = false) {
  if (cajas().length >= MAXIMO) return; const c = nuevo("input", { type: "text", maxLength: 18, value: valor, autocomplete: "off", autocapitalize: "words", spellcheck: false, enterKeyHint: "next" }), q = nuevo("button", { type: "button", ariaLabel: "Quitar jugador", textContent: "×" }), li = nuevo("li", {}, c, q);
  c.oninput = () => { juntar(); revisarLista(); }; q.onclick = () => { li.remove(); juntar(); revisarLista(); };
  c.onkeydown = (e) => { if (e.key !== "Enter") return; e.preventDefault(); const l = cajas(), i = l.indexOf(c); if (l[i + 1]) l[i + 1].focus(); else if (corto(c.value) && l.length < MAXIMO) agregarCaja("", true); else c.blur(); };
  $("#lista-jugadores").append(li); revisarLista(); if (foco) c.focus();
}
function verJugadores() { if (!ABIERTA) return; sonido.despertar(); $("#lista-jugadores").replaceChildren(); for (let i = 0; i < Math.max(MINIMO, jugadores.length); i++) agregarCaja(jugadores[i] || ""); revisarLista(); $("#jugadores").showModal(); }
function sortear(nombres) { equipo = sinRepetir(nombres.map(corto).filter(Boolean)).slice(0, MAXIMO); if (equipo.length < MINIMO) return; if ($("#jugadores").open) $("#jugadores").close(); empezar(barajar(equipo)); noSalirse(); }

// Ruleta: 11 casillas parejas (un 4, dos 3, cuatro 2 y cuatro 1). Primero sale la casilla y luego gira 3 segundos hasta dejarla bajo la flecha.
const CASILLAS = [4, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2], GAJO = 360 / CASILLAS.length, GIRO = 3000;
const palazos = (n) => `${n} ${n === 1 ? "palazo" : "palazos"}`, leQuedan = (n) => `Le ${n === 1 ? "queda" : "quedan"} ${n}`;
CASILLAS.forEach((n, i) => { const s = nuevo("span", { textContent: n }); s.style.transform = `rotate(${(i + 0.5) * GAJO}deg)`; $("#disco").append(s); });
{ const tono = { 1: ["#fff3d6", "#fbe3b0"], 2: ["#00a5b5"], 3: ["#b98ae8"], 4: ["#ffc21a"] }; $("#disco").style.background = `conic-gradient(${CASILLAS.map((n, i) => `${tono[n][i % tono[n].length]} ${i * GAJO}deg ${(i + 1) * GAJO}deg`).join(",")})`; }
function girar() {
  const i = alAzar(0, CASILLAS.length - 1), d = $("#disco"), fin = 360 * 6 - (i + 0.5) * GAJO + alAzar(-11, 11); $("#salio").textContent = "?"; $("#salieron").textContent = "Gira la ruleta…"; $("#ruleta").classList.remove("ya");
  d.style.transition = "none"; d.style.transform = "rotate(0deg)"; void d.offsetWidth; d.style.transition = `transform ${GIRO}ms cubic-bezier(.3333, 1, .6667, 1)`; d.style.transform = `rotate(${fin}deg)`; sonido.tocar("ruleta");
  return { n: CASILLAS[i], parar() { d.style.transition = "none"; $("#salio").textContent = CASILLAS[i]; $("#salieron").textContent = `¡${palazos(CASILLAS[i])}!`; $("#ruleta").classList.add("ya"); } };
}

// Tarjeta entre turno y turno: nadie pega hasta que quien sigue toca su propio nombre.
let tarjetas = 0;
function tarjeta(este, titulo, cuerpo, boton, alTocar, es = false) {
  const t = $("#turno"), b = $("#turno-listo"); $("#turno-titulo").textContent = titulo; $("#turno-cuerpo").replaceChildren(...cuerpo); b.textContent = boton; b.classList.toggle("es-nombre", !!es); b.setAttribute("aria-label", es ? `Soy ${boton}, me toca pegar` : boton); b.disabled = true; t.hidden = false; prenderPantalla();
  const yo = ++tarjetas, rueda = (($("#ruleta").hidden = !es), es ? girar() : null);
  setTimeout(() => { if (juego !== este || t.hidden || yo !== tarjetas) return; rueda?.parar(); b.disabled = false; b.focus({ preventScroll: true }); }, es ? GIRO + 50 : 450); // el nombre se prende hasta que para la ruleta
  b.onclick = () => { if (juego !== este || b.disabled) return; sonido.despertar(); alTocar(rueda?.n); };
}
function verOrden(este) { tarjeta(este, "El orden salió así", [nuevo("ol", {}, ...este.equipo.map((n) => nuevo("li", { textContent: n }))), nuevo("p", { textContent: "La ruleta te da de 1 a 4 palazos por turno. Con 2 fallos, pierdes 1 turno." })], "Empezar", () => verTurno(este)); }
function verTurno(este) {
  const quien = este.equipo[este.turno], sigue = este.equipo[proximo(este).i], b = este.brincados; pista("");
  tarjeta(este, "Le toca a", [...(este.golpes.length < este.equipo.length ? [nuevo("p", { textContent: "Cuando pare la ruleta, toca tu nombre." })] : []), ...(este.fallos[este.turno] ? [nuevo("p", { className: "ojo", textContent: "¡Cuidado! Otro fallo y pierdes 1 turno." })] : []), nuevo("p", { className: "sigue", textContent: sigue === quien ? "Después te toca otra vez" : `Después sigue ${sigue}` }), ...(b.length ? [nuevo("p", { className: "brinco", textContent: `${b.length > 1 ? b.slice(0, -1).join(", ") + " y " + b.at(-1) + " pierden" : b[0] + " pierde"} este turno` })] : [])], quien, (n) => {
    $("#turno").hidden = true; este.quedan = n; pintarMarcador(); este.desde = performance.now() + 600; este.esperando = false; pista(`¡Dale, ${quien}!\nTienes ${palazos(n)}`, 1.8); $("#pegar").focus({ preventScroll: true });
  }, true);
}
function siguiente(este) { if (juego !== este || modo !== "jugar") return; const p = proximo(este); este.turno = p.i; este.castigo = p.castigo; este.brincados = p.brinca; este.quedan = 0; pintarMarcador(); verTurno(este); }
// Que la pantalla no se apague mientras el celular anda de mano en mano, y que el botón de atrás no tire la partida.
let vela = null;
async function prenderPantalla() { try { if (!vela || vela.released) vela = await navigator.wakeLock?.request("screen"); } catch { vela = null; } }
function noSalirse() { try { history.pushState({ pinata: 1 }, ""); } catch {} }
addEventListener("popstate", () => { if (juego?.equipo && modo === "jugar" && !juego.listo) { noSalirse(); recado("La partida sigue. Para dejarla, toca Salir."); } });

function pintarMarcador() {
  const q = $("#quedan"), n = juego.equipo && !juego.listo ? juego.quedan : 0; q.hidden = !n; if (n) q.replaceChildren(nuevo("span", { textContent: juego.equipo[juego.turno] }), nuevo("b", { textContent: n === 1 ? "último palazo" : `quedan ${n} palazos` }));
  if (juego.equipo) { $("#aciertos").textContent = juego.aciertos; $("#fallas").replaceChildren(nuevo("b", { textContent: juego.fallas })); $("#marcador").setAttribute("aria-label", `Aciertos: ${juego.aciertos}. Fallas: ${juego.fallas}.`); return; }
  $("#aciertos").textContent = juego.aciertos; $("#fallas").replaceChildren(...Array.from({ length: FALLAS }, (_, i) => nuevo("i", { className: i < juego.fallas ? "va" : "" })));
  $("#marcador").setAttribute("aria-label", `Aciertos: ${juego.aciertos}. Fallas: ${juego.fallas} de ${FALLAS}.`);
}
async function perder(este) { // no se arma video: la piñata sigue entera. El último video guardado no se toca.
  const yo = vuelta; sonido.tocar("burla", 0.55); navigator.vibrate?.([40, 80, 40, 80, 160]);
  await dormir(2500); if (yo !== vuelta) return;
  mostrarFinal(este.capturas.filter(Boolean), este);
}
async function terminar(este) {
  const yo = vuelta; guardarArchivo("video", null); video = null; setTimeout(() => yo === vuelta && sonido.musica(este.cancion), 1500);
  await dormir(4600); if (yo !== vuelta) return;
  guardarArchivo("capturas", este.capturas.filter(Boolean)); mostrarFinal(este.capturas.filter(Boolean)); $("#armando").hidden = false; $(".barra i").style.transform = "scaleX(0)";
  const quien = este.golpes[este.golpes.length - 1].quien; ponerQuien(quien);
  try {
    await Promise.all([document.fonts.load("60px Chicle"), document.fonts.load("700 40px Rubik")]).catch(() => {});
    const v = await hacerVideo({ diseno: este.d, semilla: este.semilla, golpes: este.golpes, fotos: este.fotos.map((f, i) => f || este.capturas[i]?.b), cancion: este.cancion, extra: escena.p.sonido, nombre: este.nombre, piezas: escena.p, fondo: escena.fondo, direccion: CORTA }, (p) => { if (yo === vuelta) $(".barra i").style.transform = `scaleX(${limitar(p, 0, 1)})`; }, () => yo !== vuelta);
    if (yo !== vuelta) return; v.nuevo = NUEVO; v.quien = quien; guardarArchivo("video", v); ponerVideo(v);
  } catch (e) {
    if (yo !== vuelta) return; console.warn("video", e); $("#armando").hidden = true; avisar("Este navegador no pudo armar el video. Tus fotos sí quedaron: tócalas para compartirlas. Para el video, abre la página en Chrome o Safari.");
  }
}

// ——— Final: video, fotos y compartir ———
function avisar(t) { $("#aviso").textContent = t; $("#aviso").hidden = !t; }
let perdida = false, campeon = "";
const tituloFinal = () => (campeon ? `¡La rompió ${campeon}!` : `¡Feliz año nuevo ${anioVideo}!`);
function ponerQuien(q) { campeon = q || ""; $("#titulo-final").textContent = tituloFinal(); $("#otra").textContent = campeon && equipo ? "Jugar otra vez" : "Romper otra igual"; }
function mostrarFinal(capturas, perdio = null) {
  perdida = !!perdio; $("#final").classList.toggle("perdio", perdida); $("#perdiste").textContent = perdio ? `Fallaste ${FALLAS} veces y el ${VIEJO} sigue ahí colgado. ${perdio.aciertos ? `Le diste ${perdio.aciertos} ${perdio.aciertos === 1 ? "vez" : "veces"}.` : "No le diste ni una."} ¡Va de nuevo!` : "";
  anioVideo = NUEVO; ponerQuien(""); if (perdio) $("#titulo-final").textContent = "¡Se te fue viva la piñata!"; ponerModo("final"); avisar(""); $("#armando").hidden = true; const v = $("#video"); v.hidden = true; v.removeAttribute("src"); $("#compartir").disabled = $("#bajar").disabled = true; $("#final").hidden = false; $("#final").scrollTop = 0;
  album.forEach((u) => URL.revokeObjectURL(u)); album = [];
  $("#album").replaceChildren(...capturas.map((q, i) => { const { b, t } = q.b ? q : { b: q, t: i === capturas.length - 1 ? "¡Se rompió!" : `Golpe ${i + 1}` }, u = URL.createObjectURL(b); album.push(u); return nuevo("li", {}, nuevo("button", { type: "button", onclick: () => verFoto(b, u, i, t) }, nuevo("img", { loading: "lazy", src: u, alt: "" }), t)); }));
}
let direccionVideo = "";
function ponerVideo(d) {
  anioVideo = d.nuevo || (ABIERTA ? NUEVO : NUEVO - 1); ponerQuien(d.quien); video = d; URL.revokeObjectURL(direccionVideo); direccionVideo = URL.createObjectURL(d.blob); const v = $("#video"); v.src = direccionVideo; v.hidden = false; $("#armando").hidden = true; $("#compartir").disabled = $("#bajar").disabled = false; sonido.callar(); v.play().catch(() => {});
  if (d.ext !== "mp4") avisar("Tu navegador hizo el video en formato WebM. Si WhatsApp no lo acepta, abre la página en Chrome o Safari.");
}
let relojRecado = 0;
function recado(t) { const r = $("#recado"); r.textContent = t; r.classList.add("ver"); clearTimeout(relojRecado); relojRecado = setTimeout(() => r.classList.remove("ver"), 4200); }
let anioVideo = NUEVO; // un video guardado conserva su año
const mensaje = () => perdida ? `¡Casi rompo mi piñata del ${VIEJO}! 🪅 A ver si tú sí le das en Adiós año viejo: ${PAGINA}` : campeon ? `¡Feliz año nuevo ${anioVideo}! 🪅 Jugamos piñata compartida y ${campeon} rompió el ${anioVideo - 1}. Júntense a romper la suya en Adiós año viejo: ${PAGINA}` : `¡Feliz año nuevo ${anioVideo}! 🪅 Así rompí mi piñata del ${anioVideo - 1}. Rompe la tuya en Adiós año viejo: ${PAGINA}`;
function descargar(blob, nombre) { const u = URL.createObjectURL(blob), a = nuevo("a", { href: u, download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
async function copiar(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
async function compartirArchivo(blob, nombre) {
  const f = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], text: mensaje() }); return; } catch (e) { if (e.name === "AbortError") return; console.warn("compartir", e); }
  }
  descargar(blob, nombre); recado((await copiar(mensaje())) ? "Se descargó y copié el mensaje con la página: pégalo al mandarlo." : "Se descargó. Mándalo desde tu galería.");
}
async function mandarPagina() {
  if (navigator.share) { try { await navigator.share({ title: "Adiós año viejo", text: `Rompe tu piñata del ${VIEJO} y recibe el ${NUEVO} 🪅`, url: PAGINA }); return; } catch (e) { if (e.name === "AbortError") return; } }
  recado((await copiar(PAGINA)) ? "Listo, copié la dirección de la página." : PAGINA);
}
let fotoActual = null;
function verFoto(b, u, i, t) { fotoActual = [b, `pinata-golpe-${i + 1}.jpg`]; $("#foto img").src = u; $("#foto img").alt = `Captura: ${t}`; $("#video").pause(); $("#foto").showModal(); }
function aEditar() { vuelta++; juego = null; sonido.callar(); $("#video").pause(); $("#final").hidden = true; escena.t = 0; escena.reiniciar(); ponerModo("editar"); revisarUltimo(); }
async function revisarUltimo() { const v = await leerArchivo("video"); document.querySelectorAll("[data-ultimo]").forEach((b) => { b.hidden = !v?.blob; }); }

// ——— Arranque ———
function pintarNombre() { $("#arriba h1").textContent = document.title = nombre ? `Adiós año viejo de ${nombre}` : "Adiós año viejo"; }
$("#nombre").value = nombre; pintarNombre();
$("#nombre").oninput = (e) => { nombre = limpio(e.target.value); guardar("nombre", nombre); pintarNombre(); };
$("#nombre").onkeydown = (e) => { if (e.key === "Enter") e.target.blur(); }; $("#nombre").onblur = (e) => { e.target.value = nombre; };
$("#romper").onclick = $("#reintentar").onclick = () => empezar(); $("#otra").onclick = () => (campeon && equipo ? sortear(equipo) : empezar());
$("#compartida").onclick = verJugadores; $("#otro-jugador").onclick = () => agregarCaja("", true); $("#sortear").onclick = () => sortear(jugadores); $("#jugadores-cerrar").onclick = () => $("#jugadores").close(); $("#turno-salir").onclick = () => aEditar(); $("#editar").onclick = $("#cerrar-final").onclick = $("#volver").onclick = aEditar; $("#sorpresa").onclick = sorpresa;
$("#compartir").onclick = () => video && compartirArchivo(video.blob, `feliz-${anioVideo}.` + video.ext); $("#bajar").onclick = () => { if (video) { descargar(video.blob, `feliz-${anioVideo}.` + video.ext); recado("Descargando tu video…"); } }; $("#enlace").onclick = mandarPagina;
$("#foto-compartir").onclick = () => compartirArchivo(...fotoActual); $("#foto-bajar").onclick = () => descargar(...fotoActual); $("#foto-cerrar").onclick = () => $("#foto").close();
const verUltimo = async () => { const [v, c] = [await leerArchivo("video"), await leerArchivo("capturas")]; if (!v?.blob) return; vuelta++; equipo = null; mostrarFinal(c || []); ponerVideo(v); };
document.querySelectorAll("[data-ultimo]").forEach((b) => { b.onclick = verUltimo; });
const pintarSonido = () => $("#sonido").setAttribute("aria-pressed", sonido.prendido); $("#sonido").onclick = () => { sonido.prendido = !sonido.prendido; guardar("sonido", sonido.prendido); pintarSonido(); if (sonido.prendido) { sonido.despertar(); sonido.tocar("golpe1"); } else sonido.callar(); }; pintarSonido();
tela.addEventListener("pointerdown", (e) => { if (modo === "jugar") { e.preventDefault(); if (e.isPrimary !== false && !e.button) pegar(...aEscenario(e)); } else if (modo === "editar" && !quieto && escena) { const [x] = aEscenario(e); escena.om += x < 360 ? 0.3 : -0.3; escena.gv += x < 360 ? 1.4 : -1.4; } });
$("#parar").onclick = () => sonido.callar(); document.addEventListener("visibilitychange", () => { if (document.hidden) sonido.callar(); });
// Con teclado no hay cómo apuntar: busca un lugar donde sí haya piñata.
$("#pegar").onclick = () => { const c = escena.centro(); let x = c.x, y = c.y; for (let i = 0; i < 25; i++) { x = c.x + alAzar(-150, 150); y = c.y + alAzar(-120, 130); if (escena.toca(x, y)) break; } pegar(x, y); };
addEventListener("resize", medir); new ResizeObserver(medir).observe($("#foro"));
if (!PALETAS.some(esTema)) parte = ["bola"];
if (!ABIERTA) { document.body.dataset.cerrada = ""; $("#vuelve").textContent = `La piñata ya se guardó. Vuelve el ${ABRE.dia} de ${["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][ABRE.mes - 1]} para romper el ${VIEJO} y recibir el ${NUEVO}.`; }

// ——— Ajustes: la versión sale de la dirección con que index.html pidió este archivo, así siempre es la que está corriendo ———
const VERSION = +new URL(import.meta.url).searchParams.get("v");
async function verAjustes() {
  const d = $("#ajustes"), nota = $("#hay-nueva"), b = $("#actualizar"); $("#version").textContent = `Versión ${VERSION}`; nota.textContent = "Revisando si hay una más nueva…"; b.hidden = true; if (!d.open) d.showModal();
  try {
    if (navigator.onLine === false) throw 0; const r = await fetch("./index.html", { cache: "no-store" }), ultima = +/app\.js\?v=(\d+)/.exec(await r.text())[1];
    b.hidden = ultima <= VERSION; nota.textContent = b.hidden ? "Tienes la más nueva." : `Ya salió la versión ${ultima}. Tu piñata, tu nombre y tu video se quedan guardados.`;
  } catch { nota.textContent = "No pude revisar si hay una más nueva. Checa tu internet."; }
}
async function actualizar() {
  $("#actualizar").disabled = true; $("#hay-nueva").textContent = "Actualizando…";
  try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch {} // solo cambia el programa: no se borra nada guardado
  try { await fetch("./", { cache: "reload" }); } catch {} location.reload();
}
document.querySelectorAll("[data-ajustes]").forEach((b) => { b.onclick = verAjustes; }); $("#actualizar").onclick = actualizar; $("#ajustes-cerrar").onclick = () => $("#ajustes").close(); $("#ajustes").onclick = (e) => { if (e.target === $("#ajustes")) $("#ajustes").close(); };

armarPanel(); medir(); rehacer(); pintarPanel(); revisarUltimo(); requestAnimationFrame(cuadro); setTimeout(() => sonido.preparar(cancion), 600);
document.fonts?.load("60px Chicle").catch(() => {});
