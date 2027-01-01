/* © Palleiro 2026 · El armario L-1 entero, para tocarlo. Piezas .glb de Astra (V11); bornas, cables, rótulos, pantallas y maniobra, aquí.
   Mundo en mm: x a la derecha, y arriba, el frente a +z. Lo que se ve va fundido por materiales (capa 0);
   lo que se toca son las piezas sueltas, que no se dibujan (capa 1). */
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), G = Math.PI / 180;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = id => document.getElementById(id);

/* ---------- ESCENA ---------- */
let render;
try { render = new T.WebGLRenderer({antialias: true}); }
catch (e) { $('pista').textContent = 'Este navegador no puede dibujar en 3D.'; throw e; }
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.02;
render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap; render.shadowMap.autoUpdate = false;
$('lienzo').append(render.domElement);
const escena = new T.Scene(); escena.background = new T.Color('#171717');
escena.environment = new T.PMREMGenerator(render).fromScene(new T.RoomEnvironment(), 0.03).texture; escena.environmentIntensity = 0.36;
const camara = new T.PerspectiveCamera(30, 1, 20, 14000);
const mandos = new T.OrbitControls(camara, render.domElement);
mandos.enableDamping = true; mandos.minDistance = 260; mandos.maxDistance = 9000; mandos.minPolarAngle = 0.5; mandos.maxPolarAngle = 1.9;
mandos.minAzimuthAngle = -1.5; mandos.maxAzimuthAngle = 1.5;
const sol = new T.SpotLight('#fff1dd', 3.1, 0, 0.5, 1, 0); sol.position.set(-1300, 3600, 3900); sol.target.position.set(430, 1120, -300);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.camera.near = 2500; sol.shadow.camera.far = 7500; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 1.2;
const contra = new T.DirectionalLight('#a9c4dc', 0.55); contra.position.set(2600, 900, 1600);
const dentro = new T.PointLight('#fff3e0', 0, 0, 1.1); dentro.position.set(430, 2215, -330);   // la luz del armario, del circuito -F4
escena.add(sol, sol.target, contra, dentro);

/* ---------- MATERIALES ---------- */
const plastico = (c, r = 0.5) => new T.MeshStandardMaterial({color: c, roughness: r});
const metal = (c, r) => new T.MeshStandardMaterial({color: c, metalness: 1, roughness: r});
const MB = {CUERPO: plastico('#6e7275', 0.55), MANDO: plastico('#f0b400', 0.4), NARANJA: plastico('#d9651b', 0.45), METAL: metal('#d9d4c8', 0.3), CABLE: plastico('#171717', 0.5), MANGUITO: plastico('#f4f1e6', 0.6), COLLARIN: plastico('#2d6aa8', 0.45)};
for (const m of [MB.METAL]) { m.envMap = escena.environment; m.envMapIntensity = 0.95; }
const MAT = {};                                // los de los .glb, uno por nombre
function unico(m) {
  if (MAT[m.name]) return MAT[m.name];
  if (m.metalness > 0.5) { m.envMap = escena.environment; m.envMapIntensity = 0.85; }
  if (m.name === 'CRISTAL') { m.opacity = 0.14; m.roughness = 0.05; m.depthWrite = false; m.envMap = escena.environment; m.envMapIntensity = 0.7; }
  return MAT[m.name] = m;
}

/* ---------- UTILIDADES ---------- */
// Junta mallas en una sola, en los ejes de «ancla»
function fundir(mallas, ancla, mat) {
  const inv = ancla.matrixWorld.clone().invert(), m4 = new T.Matrix4(); let nv = 0, ni = 0;
  for (const o of mallas) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, i = 0; const p = V(0, 0, 0);
  for (const o of mallas) {
    const g = o.geometry, a = g.attributes.position, b = g.attributes.normal; m4.multiplyMatrices(inv, o.matrixWorld);
    for (let k = 0; k < a.count; k++) { p.fromBufferAttribute(a, k).applyMatrix4(m4).toArray(P, (v + k) * 3); p.fromBufferAttribute(b, k).transformDirection(m4).toArray(N, (v + k) * 3); }
    const n = g.index ? g.index.count : a.count; for (let k = 0; k < n; k++) I[i + k] = v + (g.index ? g.index.getX(k) : k);
    v += a.count; i += n;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(new T.BufferAttribute(I, 1));
  return malla(g, mat);
}
function malla(g, m) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = m.name !== 'CRISTAL' && m.name !== 'PANTALLA'; return o; }
// Todos los rótulos en una sola imagen: una llamada de dibujo por pieza
const hoja = document.createElement('canvas'); hoja.width = hoja.height = 2048;
const pincel = hoja.getContext('2d'), sitio = {x: 2, y: 2, alto: 0}, puestos = {};
const LETRA = '"Space Grotesk",Arial,sans-serif';
const texHoja = new T.CanvasTexture(hoja); texHoja.colorSpace = T.SRGBColorSpace; texHoja.anisotropy = 8;
const matHoja = new T.MeshStandardMaterial({map: texHoja, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
function escribir(t, ancho, alto, fondo) {
  const k = [t, ancho, alto, fondo].join('|'); if (puestos[k]) return puestos[k];
  const h = 56, w = Math.round(Math.min(900, h * ancho / alto)); if (sitio.x + w + 4 > 2048) { sitio.x = 2; sitio.y += sitio.alto + 4; sitio.alto = 0; }
  const {x, y} = sitio; sitio.x += w + 4; sitio.alto = Math.max(sitio.alto, h);
  pincel.fillStyle = fondo; pincel.fillRect(x - 1, y - 1, w + 2, h + 2); pincel.fillStyle = '#111'; pincel.textAlign = 'center'; pincel.textBaseline = 'middle';
  let s = h * 0.74; pincel.font = `600 ${s}px ${LETRA}`; const l = pincel.measureText(t).width; if (l > w * 0.9) { s *= w * 0.9 / l; pincel.font = `600 ${s}px ${LETRA}`; }
  pincel.fillText(t, x + w / 2, y + h * 0.54);
  return puestos[k] = [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
}
function rotulos(L, ancla, esc) {                // esc: mm por unidad del ancla
  const P = [], N = [], U = [], I = [];
  for (const {t, p, w, h, f} of L) {
    const [a, b, c, d] = escribir(t, w, h, f), n = P.length / 3, X = w / 2 / esc, Y = h / 2 / esc;
    P.push(p.x - X, p.y - Y, p.z, p.x + X, p.y - Y, p.z, p.x + X, p.y + Y, p.z, p.x - X, p.y + Y, p.z); for (let q = 0; q < 4; q++) N.push(0, 0, 1); U.push(a, b, c, b, c, d, a, d); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
  const o = new T.Mesh(g, matHoja); o.receiveShadow = true; ancla.add(o); return o;
}
const leer = n => new Promise((ok, mal) => new T.GLTFLoader().parse(Uint8Array.from(atob(PIEZAS[n]), c => c.charCodeAt(0)).buffer, '', g => { PIEZAS[n] = 0; ok(g.scene); }, mal));

/* ---------- ESTADO ---------- */
const E = {puerta: 0, bastidor: 0, F: [1, 1, 1, 1], cerrado: 1, local: 1, pag: [0, 0], vista: 'todo', carga: 262};
const mov = {};                                  // nombre: {v (0..1), a (destino), t (segundos), pon(valor suavizado)}
const s3 = k => k * k * (3 - 2 * k);
function movible(n, t, pon) { mov[n] = {v: 0, a: 0, t, pon}; pon(0); }
let sucio = 3, sombra = true; const pintar = (n = 3) => { sucio = Math.max(sucio, n); };
function decir(a, b, mas) { $('estado').querySelector('strong').textContent = a; $('estado').querySelector('span').textContent = b; $('mas').hidden = !mas; if (window.ARMARIO) medir(); }
const mu = n => E.F[n] === 1;

/* ---------- PANTALLAS DE LOS RELÉS ---------- */
const PAGS = [['Medidas', 'Distancia', 'Avisos'], ['Medidas', 'Mando', 'Avisos']];
const pant = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 480; c.height = 640; const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return {c, x: c.getContext('2d'), t, m: new T.MeshStandardMaterial({color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.85, roughness: 0.2})}; });
function avisos() { const L = []; if (!E.cerrado) L.push('52L abierto'); if (!mu(0)) L.push('Falta 125 V · principal'); if (!mu(1)) L.push('Falta 125 V · respaldo'); if (!mu(2)) L.push('Falla la teleprotección'); if (!mu(3)) L.push('Falta 220 V · auxiliares'); if (!E.local) L.push('Mando en remoto'); return L; }
function pantallas() {
  const num = (v, d = 0) => v.toFixed(d).replace('.', ',');
  pant.forEach(({x, t, m}, i) => {
    const viva = mu(i); m.emissiveIntensity = viva ? 0.85 : 0;
    if (viva) {
      const I = E.cerrado ? E.carga : 0, U = 66.2, p = E.pag[i], txt = (s, X, Y, tam = 30, peso = 500, al = 'left', c = '#171717') => { x.font = `${peso} ${tam}px ${LETRA}`; x.textAlign = al; x.fillStyle = c; x.fillText(s, X, Y); };
      x.fillStyle = '#e9efe9'; x.fillRect(0, 0, 480, 640); x.fillStyle = '#30485b'; x.fillRect(0, 0, 480, 74);
      txt('L-1 · ' + PAGS[i][p], 24, 49, 34, 700, 'left', '#fff'); txt(`${p + 1}/3`, 456, 48, 28, 500, 'right', '#fff');
      const fila = (k, a, b) => { const Y = 140 + k * 62; txt(a, 24, Y); txt(b, 456, Y, 34, 700, 'right'); x.fillStyle = '#b9c3bd'; x.fillRect(24, Y + 20, 432, 2); };
      if (PAGS[i][p] === 'Medidas') [['Intensidad R', num(I) + ' A'], ['Intensidad S', num(I ? I + 1 : 0) + ' A'], ['Intensidad T', num(I ? I - 1 : 0) + ' A'], ['Tensión R-S', num(U, 1) + ' kV'], ['Potencia', num(Math.sqrt(3) * U * I / 1000, 1) + ' MW'], ['Frecuencia', '50,0 Hz']].forEach((f, k) => fila(k, ...f));
      else if (PAGS[i][p] === 'Distancia') {
        x.lineWidth = 3; x.strokeStyle = '#8d9a93'; x.beginPath(); x.moveTo(60, 430); x.lineTo(450, 430); x.moveTo(130, 110); x.lineTo(130, 490); x.stroke(); txt('R', 446, 462, 24, 500, 'right'); txt('X', 112, 128, 24, 500, 'right');
        [[150, 240, '#30485b', 'Zona 1'], [200, 310, '#cc8528', 'Zona 2']].forEach(([w, h, c, n]) => { x.strokeStyle = c; x.lineWidth = 5; x.strokeRect(112, 430 - h * 0.9, w, h * 0.9 + 18); txt(n, 122, 430 - h * 0.9 + 30, 22, 700, 'left', c); });
        if (I) { x.fillStyle = '#171717'; x.beginPath(); x.arc(416, 408, 9, 0, 7); x.fill(); txt('Carga', 440, 390, 22, 500, 'right'); }
        txt(I ? 'Impedancia vista  ' + num(U * 1000 / Math.sqrt(3) / I) + ' Ω' : 'Sin corriente, sin impedancia', 24, 548, 28, 700); txt('Fuera de zona: no dispara', 24, 594, 26);
      } else if (PAGS[i][p] === 'Mando') {
        const c = E.cerrado; x.strokeStyle = x.fillStyle = '#171717'; x.lineWidth = 6; x.beginPath(); x.moveTo(110, 120); x.lineTo(370, 120); x.moveTo(240, 120); x.lineTo(240, 210); x.moveTo(240, 290); x.lineTo(240, 430); x.stroke(); txt('Barras 66 kV', 24, 108, 24);
        x.strokeRect(200, 210, 80, 80); if (c) x.fillRect(200, 210, 80, 80); x.beginPath(); x.moveTo(222, 410); x.lineTo(240, 440); x.lineTo(258, 410); x.stroke(); txt('52L', 300, 244, 28, 700); txt(c ? 'Cerrado' : 'Abierto', 300, 280, 28); txt('Línea L-1', 276, 432, 24);
        txt(E.local ? 'Mando local' : 'Mando remoto', 24, 520, 30, 700); txt(E.local ? 'I cierra, O abre' : 'Aquí no se admiten órdenes', 24, 562, 28);
      } else { const L = avisos(); if (!L.length) txt('Sin avisos', 24, 150, 32, 700); L.forEach((s, k) => { x.fillStyle = '#cc8528'; x.fillRect(24, 120 + k * 62, 12, 36); txt(s, 52, 150 + k * 62, 29); }); }
      if (PAGS[i][p] !== 'Distancia') txt('◀ ▶ cambian de página', 24, 616, 24, 500, 'left', '#55625b');
    }
    t.needsUpdate = true;
  });
}

/* ---------- MONTAJE ---------- */
const raiz = new T.Group(); escena.add(raiz);
const ent = {}, nodo = (id, n) => ent[id].g.getObjectByName(n), FIJOS_TIPO = {canaleta_100: 1, carril_100: 1};
const tramos = {}, reles = [], lentes = {}, leds = [[], []], bornasI = {};
const tocables = [];

function luces() {
  const H = {'-H1': mu(1) && !E.cerrado, '-H2': mu(1) && E.cerrado, '-H3': !(mu(0) && mu(1) && mu(2))};
  for (const [id, o] of Object.entries(lentes)) { o.m.emissiveIntensity = H[id] ? 0.8 : 0; o.m.color.copy(o.c).multiplyScalar(H[id] ? 1 : 0.28); }
  leds.forEach((L, i) => L.forEach(({n, m}) => { const si = mu(i) && (n === 1 || (n === 3 && avisos().length)); m.color.set(si ? '#000' : '#22282a'); m.emissive.set(n === 1 ? '#35e065' : '#ffae2b'); m.emissiveIntensity = si ? 1.6 : 0; }));
  dentro.intensity = mu(3) ? 520 * Math.min(1, mov.puerta ? 0.35 + mov.puerta.v : 0.35) : 0;
  pantallas(); pintar();
}

async function montar() {
  const nombres = Object.keys(PIEZAS), pz = Object.fromEntries(await Promise.all(nombres.map(async n => [n, await leer(n)])));
  for (const s of Object.values(pz)) s.traverse(o => { if (o.isMesh) { o.material = unico(o.material); o.layers.set(1); } });
  for (const e of ARMARIO_L1) {
    const g = new T.Group(); g.position.set(...e.p); g.rotation.z = e.g * G; ent[e.id] = {...e, g};
    const padre = !e.padre ? raiz : e.padre === 'bastidor' ? nodo('bastidor', 'bastidor') : ent[e.padre].g;
    // el nodo bastidor ya viene a escala 1000: dentro de él se deshace
    if (e.padre === 'bastidor') { const k = ent.bastidor.dentro ??= (() => { const q = new T.Group(); q.scale.setScalar(0.001); padre.add(q); return q; })(); k.add(g); } else padre.add(g);
    if (e.pieza) { const s = pz[e.lejos ? e.pieza + '_lejos' : e.pieza].clone(); s.scale.setScalar(1000); g.add(s); e.m = s; ent[e.id].m = s; s.traverse(o => { o.userData = {...o.userData, id: e.id, nodo: o.name}; }); }
    const t = /^(C\w+|R\d)_\d+$/.exec(e.id); if (t) (tramos[t[1]] ??= []).push(ent[e.id]);
  }
  raiz.updateMatrixWorld(true);

  // anclas: lo que se mueve solo
  const anclas = new Map();                      // nodo -> mallas
  const MOVILES = {'puerta': ['puerta', 'manilla'], 'bastidor': ['bastidor'], '-BP1': ['tapa', 'peine'], '-BP2': ['tapa', 'peine'], '-S1': ['mando'], '-S2': ['boton'], '-H1': ['lente'], '-H2': ['lente'], '-H3': ['lente'], '-F1': ['palanca'], '-F2': ['palanca'], '-F3': ['palanca'], '-F4': ['palanca']};
  const fijo = new T.Group(); raiz.add(fijo); anclas.set(fijo, []);
  for (const [id, L] of Object.entries(MOVILES)) for (const n of L) anclas.set(nodo(id, n), []);
  for (const n of Object.keys(tramos)) { const t = tramos[n]; t.fijo = new T.Group(); t.tapa = new T.Group(); ent.placa.g.add(t.fijo, t.tapa); anclas.set(t.fijo, []); anclas.set(t.tapa, []); }
  ['-K1', '-K2'].forEach((id, i) => { const r = reles[i] = {id, lejos: new T.Group()}; ent[id].g.add(r.lejos); anclas.set(r.lejos, []); });
  raiz.updateMatrixWorld(true);
  const mallas = []; raiz.traverse(o => { if (o.isMesh) mallas.push(o); });
  for (const o of mallas) {
    const id = o.userData.id, t = /^(C\w+|R\d)_\d+$/.exec(id); let a = null;
    if (t) { let tapa = false; for (let q = o; q; q = q.parent) if (q.name === 'tapa') tapa = true; a = tapa ? tramos[t[1]].tapa : tramos[t[1]].fijo; }
    else if (id[1] === 'K') a = reles[id[2] - 1].lejos;
    else for (let q = o; q && !a; q = q.parent) if (anclas.has(q)) a = q;
    if (o.material.name !== 'PANTALLA') anclas.get(a || fijo).push(o);
    tocables.push(o);
  }
  for (const [a, L] of anclas) {
    const por = new Map(); for (const o of L) por.set(o.material, [...(por.get(o.material) || []), o]);
    for (const [m, q] of por) {
      let mat = m; const id = q[0].userData.id;
      if (lentes[id] === undefined && id && id[1] === 'H' && a !== fijo && a.name === 'lente') { const c = new T.Color(ent[id].color); mat = new T.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: 0, roughness: 0.25}); lentes[id] = {m: mat, c}; }
      const f = fundir(q, a, mat); if (m.name === 'CRISTAL') { f.renderOrder = 5; f.castShadow = false; } a.add(f);
    }
  }
  // pantallas
  reles.forEach((r, i) => { const s = nodo(r.id, 'pantalla'); const c = new T.Mesh(s.geometry, pant[i].m); s.add(c); });
  // rótulos: los de las teclas solo se ven de cerca
  for (const e of Object.values(ent)) {
    const por = {}; e.r.forEach(([t, p, w, h, f, n]) => (por[n] ??= []).push({t, p: V(...p), w, h, f}));
    for (const [n, L] of Object.entries(por)) {
      if (e.id[1] === 'K') { if (n === '0') { rotulos(L, e.g, 1); } else (reles[e.id[2] - 1].rot ??= {})[n] = L; continue; }
      if (n === '0') { rotulos(L, e.g, 1); continue; }
      const q = nodo(e.id, n), inv = q.matrixWorld.clone().invert(); for (const l of L) l.p.applyMatrix4(e.g.matrixWorld).applyMatrix4(inv); rotulos(L, q, 1000);
    }
  }
  bornas(); cables();
  texHoja.needsUpdate = true;

  /* movimientos */
  const gira = (id, n, eje, grados) => { const o = nodo(id, n), b = o.rotation[eje]; return v => { o.rotation[eje] = b + grados * G * v; }; };
  const corre = (id, n, mm) => { const o = nodo(id, n), b = o.position.z; return v => { o.position.z = b + mm / 1000 * v; }; };
  movible('manilla', 0.3, gira('puerta', 'manilla', 'x', -34)); movible('puerta', 1.5, gira('puerta', 'puerta', 'y', 115));
  const gb = gira('bastidor', 'bastidor', 'y', -90); movible('bastidor', 1.7, v => { gb(v); mazos(); });
  for (const b of ['-BP1', '-BP2']) { movible(b + 't', 0.7, gira(b, 'tapa', 'y', -105)); movible(b + 'p', 0.7, corre(b, 'peine', 60)); }
  movible('-S1', 0.25, gira('-S1', 'mando', 'z', 90)); movible('-S2', 0.1, corre('-S2', 'boton', -2.5));
  for (const f of ['-F1', '-F2', '-F3', '-F4']) movible(f, 0.12, gira(f, 'palanca', 'x', 52));
  for (const [n, t] of Object.entries(tramos)) if (n[0] === 'C') { t.a = 0; movible(n, 0.5, v => { t.tapa.position.z = v * 90; t.tapa.visible = v < 0.97; if (t.tapaC) t.tapaC.position.z = v * 90; }); }
  luces();
}

/* ---------- BORNAS LIGERAS ---------- */
function bornas() {
  const aXZ = new T.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)), ident = new T.Group(); ident.updateMatrixWorld();
  for (const [r, B] of Object.entries(BORNAS_L1)) {
    const por = {}, mete = (m, g) => (por[m === 'MANDO' && r === '-X3' ? 'NARANJA' : m] ??= []).push(new T.Mesh(g));
    for (const [m, y0, y1, c] of B.ext) { const f = new T.Shape(c.map(p => new T.Vector2(...p))); const h = m === 'CUERPO' ? 0.12 : 0; mete(m, new T.ExtrudeGeometry(f, {depth: y1 - y0 - h, bevelEnabled: false}).applyMatrix4(aXZ).translate(0, y1 - h / 2, 0)); }
    for (const [m, x, p] of B.rev) mete(m, new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(a, b)), 8).rotateX(Math.PI / 2).translate(x, B.eje, 0));
    const g = new T.Group(); g.matrixAutoUpdate = false; g.matrix.makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1)); ent[r].g.add(g);
    const n = BORNERO[r].length, L = n * B.paso, m4 = new T.Matrix4(), yDe = i => L / 2 - (i + 1) * B.paso;
    for (const [m, q] of Object.entries(por)) {
      const o = new T.InstancedMesh(fundir(q, ident, MB[m]).geometry, MB[m], n); for (let i = 0; i < n; i++) o.setMatrixAt(i, m4.makeTranslation(0, yDe(i), 0));
      o.castShadow = o.receiveShadow = true; o.layers.enable(1); o.userData = {id: r}; g.add(o); tocables.push(o);
    }
    // tira de números, una imagen por regletero
    const [X, Z, H] = {'-X1': [13.2, 43.7, 7], '-X2': [2.2, 45.5, 6.4], '-X3': [20.6, 35.9, 3.6]}[r];
    const c = document.createElement('canvas'), k = r === '-X1' ? 72 : 40; c.width = n * k; c.height = Math.round(k * H / B.paso); const x = c.getContext('2d');
    x.fillStyle = '#f6f4ec'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#111'; x.font = `600 ${Math.min(c.height * 0.86, k * 0.6)}px ${LETRA}`;
    for (let i = 0; i < n; i++) { x.fillText(i + 1, (i + 0.5) * k, c.height * 0.54); x.fillRect(i * k, 0, 2, c.height); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const s = new T.Mesh(new T.PlaneGeometry(L, H), new T.MeshStandardMaterial({map: t, roughness: 0.6})); s.position.set(0, X, Z); ent[r].g.add(s);
    // los topes de los dos extremos
    for (const q of [-L / 2 - 5.4, L / 2 + 5.4]) { const o = malla(new T.BoxGeometry(10, 54, 30), MB.CUERPO); o.position.set(q, 0, 21); ent[r].g.add(o); }
    bornasI[r] = {n, L, paso: B.paso};
  }
}

/* ---------- CABLES ---------- */
const mazo = [];
function cables() {
  const hilos = [], tubos = [], collares = [], ident = new T.Group(); ident.updateMatrixWorld();
  const azar = n => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s) - 0.5; };
  const meter = (id, pts, r, seg = 9) => hilos.push(Object.assign(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 6)), {userData: {id}}));
  const BOCA = {'-X1': [30, 30, 23.3, 1.75], '-X2': [37, 41, 24.7, 1.4], '-X3': [18, 23, 29, 1.4]}; let k = 0;
  for (const [r, [a, b, z, rad]] of Object.entries(BOCA)) BORNERO[r].forEach((d, i) => {
    if (!d) return; const {L, paso} = bornasI[r], y0 = ent[r].p[1], X = -L / 2 + i * paso + paso - BORNAS_L1[r].eje, Z = z + 2;
    for (const [s, l] of [[1, b], [-1, a]]) {
      const q = azar(++k), w = azar(k + 500);
      meter(r, [V(X, y0 + s * (l - 4), Z), V(X, y0 + s * (l + 9), Z), V(X + q * 2, y0 + s * (l + (101 - l) * 0.55), Z + 2 + w * 5), V(X + q * 4, y0 + s * 106, 26 + w * 8)], rad);
      const c = new T.Mesh(new T.CylinderGeometry(rad + 0.6, rad + 0.6, 8, 7)); c.position.set(X, y0 + s * (l + 12.5), Z); tubos.push(c);
      if (r === '-X1') { const e = new T.Mesh(new T.CylinderGeometry(rad + 0.9, rad + 0.9, 6, 7)); e.position.set(X, y0 + s * (l + 3.5), Z); collares.push(e); }
    }
  });
  for (const f of ['-F1', '-F2', '-F3', '-F4']) for (const dx of [-8.75, 8.75]) for (const s of [1, -1]) { const [x, y] = ent[f].p, q = azar(++k); meter(f, [V(x + dx, y + s * 38, 36), V(x + dx, y + s * 54, 36), V(x + dx + q * 3, y + s * 78, 38), V(x + dx + q * 6, y + s * 114, 30)], 1.75); }
  // dentro de las canaletas horizontales: lo que se ve al quitar la tapa
  for (const n of Object.keys(tramos)) if (/^CH/.test(n)) for (let j = 0; j < 7; j++) { const y = tramos[n][0].p[1], P = []; for (let x = -290; x <= 290; x += 58) P.push(V(x, y - 11 + (j % 4) * 7 + azar(++k) * 4, 9 + (j >> 2) * 9 + j * 2 + azar(++k) * 6)); meter(n + '_1', P, 1.75, 30); }
  const junta = (L, m) => { L.forEach(o => o.updateMatrixWorld()); const o = fundir(L, ident, m); ent.placa.g.add(o); return o; };
  junta(hilos, MB.CABLE); junta(tubos, MB.MANGUITO); junta(collares, MB.COLLARIN);
  // mazos que salen de los equipos del bastidor y pasan por el lado de las bisagras: se doblan al girarlo
  for (const [x, y, z] of [[274, 733, -236], [274, 400, -196], [274, 0, -196], [180, -556, -186]]) { const o = malla(new T.BufferGeometry(), MB.CABLE); o.layers.enable(1); o.userData = {id: 'mazo'}; o.frustumCulled = false; raiz.add(o); mazo.push({o, x, y, z}); tocables.push(o); }
}
function mazos() {
  const q = nodo('bastidor', 'bastidor'); raiz.updateMatrixWorld(true); const a = (x, y, z) => q.localToWorld(V(x / 1000, y / 1000, z / 1000));
  for (const {o, x, y, z} of mazo) {
    const Y = 1200 + y, c = new T.CatmullRomCurve3([a(x, y, z), a(x - 24, y - 10, z - 26), a((x + 60) / 2, y - 26, z - 14), a(30, y - 46, -128), V(66, Y - 78, -430), V(77, Y - 84, -610), V(77, Y - 84, -682)], false, 'centripetal');
    o.geometry.dispose(); o.geometry = new T.TubeGeometry(c, 44, 6.5, 10);
  }
}

/* ---------- DE CERCA ---------- */
// la versión con todo el detalle se trae después y solo se enseña al acercarse
function traer() {
  const s = document.createElement('script'); s.src = 'piezas-cerca.js?v=1'; document.body.append(s);
  s.onload = async () => {
    const R = await leer('rele_7SA86'), C = await leer('canaleta_100'); for (const q of [R, C]) q.traverse(o => { if (o.isMesh) { o.material = unico(o.material); o.castShadow = o.receiveShadow = true; } });
    reles.forEach((r, i) => {
      const s = R.clone(); s.scale.setScalar(1000); r.teclas = {}; const quita = [];
      const g = ent[r.id].g; g.add(s); s.updateWorldMatrix(true, true);
      // lo fijo, fundido; las teclas, llaves y luces, sueltas
      const fijas = []; s.traverse(o => { if (!o.isMesh) return; let n = o; while (n.parent !== s && !/^(tecla|led|llave|pantalla|fijo)/.test(n.name)) n = n.parent; const nm = n.name; if (nm.startsWith('pantalla')) quita.push(o); else if (nm.startsWith('fijo')) { fijas.push(o); quita.push(o); } });
      const por = new Map(); for (const o of fijas) por.set(o.material, [...(por.get(o.material) || []), o]); for (const [m, L] of por) s.add(fundir(L, s, m)); quita.forEach(o => o.removeFromParent());
      s.traverse(o => { const m = /^led_(\d+)$/.exec(o.name); if (m) { const M = new T.MeshStandardMaterial({color: '#22282a', roughness: 0.3}); o.traverse(q => { if (q.isMesh) q.material = M; }); leds[i].push({n: +m[1], m: M}); } if (o.name.startsWith('tecla_')) { r.teclas[o.name] = o; const b = o.position.z; movible(r.id + o.name, 0.08, v => { o.position.z = b - 0.0013 * v; }); } });
      for (const [n, L] of Object.entries(r.rot)) { const q = r.teclas[n]; if (!q) continue; for (const l of L) l.p.multiplyScalar(0.001).sub(q.position); rotulos(L, q, 1000); }
      s.visible = false; r.cerca = s;
    });
    const m4 = new T.Matrix4(), inv = new T.Matrix4();
    for (const [n, t] of Object.entries(tramos)) if (n[0] === 'C') {
      raiz.updateMatrixWorld(true); inv.copy(ent.placa.g.matrixWorld).invert(); const gs = [new T.Group(), new T.Group()]; C.updateMatrixWorld(true);
      C.traverse(o => { if (!o.isMesh) return; let tapa = false; for (let q = o; q; q = q.parent) if (q.name === 'tapa') tapa = true; const im = new T.InstancedMesh(o.geometry, o.material, t.length); t.forEach((e, k) => { m4.multiplyMatrices(inv, e.m.matrixWorld).multiply(o.matrixWorld); im.setMatrixAt(k, m4); }); im.castShadow = false; im.receiveShadow = true; gs[+tapa].add(im); });
      ent.placa.g.add(...gs); t.fijoC = gs[0]; t.tapaC = gs[1]; t.caja = new T.Box3(); t.forEach(e => t.caja.expandByPoint(e.g.getWorldPosition(V(0, 0, 0)))); gs.forEach(q => { q.visible = false; });
    }
    texHoja.needsUpdate = true; luces(); E.detalle = true; pintar(6);
  };
}
function detalle() {
  if (!E.detalle) return; const c = camara.position, p = V(0, 0, 0);
  for (const r of reles) { ent[r.id].g.getWorldPosition(p); const si = c.distanceTo(p) < 1500; r.cerca.visible = si; r.lejos.visible = !si; }
  for (const t of Object.values(tramos)) if (t.caja) { const si = t.caja.distanceToPoint(c) < 1000; t.fijoC.visible = si; t.tapaC.visible = si && t.tapa.visible; for (const o of t.fijo.children) o.visible = !si; for (const o of t.tapa.children) o.visible = !si; }
}

/* ---------- CÁMARA ---------- */
let vuelo = null;
const estrecha = () => camara.aspect < 1;
const VISTAS = {
  todo: () => estrecha() ? [V(430, 1130, -200), V(-0.28, 0.1, 1), 7000] : [V(430, 1130, -250), V(-0.42, 0.14, 1), 5400],
  abierto: () => estrecha() ? [V(520, 1130, -100), V(0.13, 0.1, 1), 7400] : [V(560, 1130, -100), V(0.13, 0.12, 1), 5500],
  reles: () => [V(400, 1410, -80), V(-0.16, 0.05, 1), estrecha() ? 2100 : 1650],
  bornas: () => [V(405, estrecha() ? 700 : 730, -700), V(0.2, 0.16, 1), estrecha() ? 1750 : 1500]
};
function volar([t, d, L], ya) {
  const fin = {t, p: d.normalize().multiplyScalar(L).add(t)};
  if (ya || quieto) { camara.position.copy(fin.p); mandos.target.copy(fin.t); mandos.update(); } else vuelo = {p0: camara.position.clone(), t0: mandos.target.clone(), ...fin, k: 0};
  pintar(4);
}
function ver(v, ya) { E.vista = v; volar(VISTAS[v](), ya); botones(); }
function acercar(id, L) {                         // vuela hasta una pieza, de frente a ella
  const o = ent[id], p = V(0, 0, 0), m = {'-K1': [112, 133], '-K2': [112, 133], '-TP1': [240, 66], '-BP1': [54, 64], '-BP2': [54, 64]}[id] || (id[1] === 'F' ? [(2.5 - id[2]) * 36, 0] : [0, 0]); o.g.updateWorldMatrix(true, false); p.set(m[0], m[1], 0).applyMatrix4(o.g.matrixWorld);
  const d = V(-0.14, 0.08, 1); if (o.padre === 'bastidor') d.applyAxisAngle(V(0, 1, 0), -90 * G * s3(mov.bastidor.v)); else d.set(0.2, 0.15, 1);
  E.vista = 'pieza'; volar([p, d, L * (estrecha() ? 1.45 : 1)]); botones();
}
function medir() {
  const w = innerWidth, h = innerHeight; render.setSize(w, h); camara.aspect = w / h;
  const alto = $('panel').offsetHeight, arriba = w < 700 ? 130 : 0; camara.setViewOffset(w, h, w < 700 ? 0 : -w * 0.1, (alto * (w < 700 ? 1 : 0.55) - arriba) / 2, w, h); camara.updateProjectionMatrix(); pintar(4);
}
addEventListener('resize', () => { medir(); if (!vuelo && VISTAS[E.vista]) volar(VISTAS[E.vista](), true); });

/* ---------- MANIOBRAS ---------- */
function botones() {
  $('b-puerta').textContent = E.puerta ? 'Cerrar la puerta' : 'Abrir la puerta';
  $('b-bastidor').textContent = E.bastidor ? 'Cerrar el bastidor' : 'Girar el bastidor';
  $('b-reles').hidden = E.vista === 'reles'; $('b-bornas').hidden = E.vista === 'bornas'; $('b-todo').hidden = E.vista === 'todo' || E.vista === 'abierto'; $('b-puerta').hidden = !$('b-todo').hidden; $('b-todo').style.gridColumn = E.vista === 'pieza' ? '' : '1/-1';
  $('pista').textContent = E.vista === 'todo' || E.vista === 'abierto' ? 'Gira con el dedo. Toca la puerta, un relé o lo que te llame.' : E.vista === 'bornas' ? 'Toca una borna, una palanca o una tapa de canaleta.' : 'Toca las teclas, las luces y los mandos.';
}
function texto(id, hace) { const t = TEXTOS_L1[id]; if (t) decir(t[0], hace ? t[2] : t[1]); }
function puerta(v) { E.puerta = v; if (!v) bastidor(0, true); texto('puerta', v); if (!v) decir('Puerta cerrada', 'Los equipos se ven por el cristal y siguen vigilando la línea.'); if (v && E.vista === 'todo') ver('abierto'); else if (!v && E.vista === 'abierto') ver('todo'); botones(); pintar(); }
function bastidor(v, callado) { E.bastidor = v; if (v) { E.puerta = 1; for (const b of ['-BP1', '-BP2']) ent[b].abierto = 0; } if (!callado) { texto('bastidor', v); if (!v) decir('Bastidor cerrado', 'Los relés vuelven a mirar al frente.'); } botones(); pintar(); }
$('b-puerta').onclick = () => puerta(E.puerta ? 0 : 1);
$('b-bastidor').onclick = () => { bastidor(E.bastidor ? 0 : 1); if (E.vista !== 'abierto' && E.bastidor) ver('abierto'); };
$('b-reles').onclick = () => { E.puerta = 1; bastidor(0, true); ver('reles'); decir('Los dos relés', 'Arriba, el de distancia. Abajo, el de respaldo. Si uno falla, el otro dispara.'); };
$('b-bornas').onclick = () => { bastidor(1, true); ver('bornas'); decir('Las bornas', 'Por aquí pasan los cables del parque. X1 lleva medidas y alimentación, X2 órdenes y X3 estados.'); };
$('b-todo').onclick = () => { ver(E.puerta ? 'abierto' : 'todo'); texto('armario'); };

function interruptor(cerrar, desde) {
  if (!mu(1)) return decir('Sin mando', '-F2 está abierto: el respaldo y el mando no tienen alimentación.');
  if (!E.local) return decir('Mando en remoto', 'Desde el armario no se admite la orden. Gira el selector a local.');
  if (!!E.cerrado === cerrar) return decir('Interruptor ya ' + (cerrar ? 'cerrado' : 'abierto'), 'La orden no cambia nada.');
  E.cerrado = +cerrar; luces(); decir('Interruptor de línea ' + (cerrar ? 'cerrado' : 'abierto'), cerrar ? 'La línea vuelve a dar servicio y el relé mide corriente.' : 'La corriente cae a cero. ' + (desde ? 'Para cerrarlo, la tecla I del relé de respaldo.' : 'Se cierra con la tecla I.'));
}
function tecla(i, n) {
  const k = mov[reles[i].id + n]; if (k) { k.v = quieto ? 0 : 1; k.a = 0; }
  const id = reles[i].id; if (!mu(i)) return decir(TEXTOS_L1[id][0] + ', apagado', `Sube la palanca -F${i + 1} para devolverle la alimentación.`);
  if (n === 'tecla_Cierre' || n === 'tecla_Apertura') { if (i) { E.pag[1] = 1; interruptor(n === 'tecla_Cierre'); pantallas(); } else decir('El mando va en el otro relé', 'En este armario se maniobra desde el de respaldo, con sus teclas I y O.'); return; }
  const d = {tecla_Der: 1, tecla_Abajo: 1, tecla_Izq: 2, tecla_Arriba: 2}[n]; if (d) { E.pag[i] = (E.pag[i] + d) % 3; pantallas(); return decir(PAGS[i][E.pag[i]], 'Mirar una medida no dispara nada. Las flechas cambian de página.'); }
  decir(TEXTOS_L1[id][0], 'Usa las flechas para pasar de página' + (i ? ' y las teclas I y O para maniobrar.' : '.'));
}

/* ---------- TOCAR ---------- */
const rayo = new T.Raycaster(); rayo.layers.set(1); let bajo = null;
function tocado(e) {
  rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camara);
  for (const r of rayo.intersectObjects(tocables, false)) { const d = r.object.userData, t = /^(C\w+)_\d+$/.exec(d.id || ''); if (!d.id || (t && esTapa(r.object) && mov[t[1]].a)) continue; return {...d, inst: r.instanceId, o: r.object, lejos: r.distance}; }
}
const esTapa = o => { for (let q = o; q; q = q.parent) if (q.name === 'tapa') return true; return false; };
const sub = o => { for (let q = o; q; q = q.parent) if (q.name && q.name !== 'fijo' && /^(tecla|llave|pantalla|led|tapa|peine|lente|boton|mando|palanca|manilla)/.test(q.name)) return q.name; return ''; };
function pulsar(d) {
  const id = d.id, n = sub(d.o);
  if (id === 'puerta') return puerta(E.puerta ? 0 : 1);
  if (id === 'mazo') return decir('Mazo de cables', 'Une los equipos del bastidor con el fondo. Se dobla por las bisagras al girarlo.');
  if (d.inst !== undefined) {
    const f = BORNERO[id][d.inst], ti = id === '-X1' && d.inst < 4; if (E.vista !== 'bornas') ver('bornas');
    return f ? decir(`${id}, borna ${d.inst + 1}`, `${f[0]}. Viene de: ${f[1]}. Va a: ${f[2]}.`, ti) : decir(`${id}, borna ${d.inst + 1}`, 'Libre, de reserva.');
  }
  const lejos = d.lejos > 2600;
  if (/^-K/.test(id)) { const i = id[2] - 1; if (lejos) { acercar(id, 1000); return texto(id); } if (n.startsWith('tecla')) return tecla(i, n); if (n === 'pantalla') return tecla(i, 'tecla_Der'); return texto(id); }
  if (/^-F/.test(id)) { const i = id[2] - 1; if (lejos) { acercar(id, 760); return texto(id); } E.F[i] = 1 - E.F[i]; mov[id].a = 1 - E.F[i]; luces(); if (E.F[i]) decir(id + ' conectado', TEXTOS_L1[id][1]); else texto(id, 1); return; }
  if (/^-BP/.test(id)) { if (lejos) { acercar(id, 760); return texto('bloque_pruebas'); } if (!E.bastidor) { ent[id].abierto = ent[id].abierto ? 0 : 1; ent[id].abierto ? texto('bloque_pruebas', 1) : decir('Bloque de pruebas cerrado', 'El peine vuelve a su sitio y la tapa lo protege.'); } return pintar(); }
  if (/^-[SH]/.test(id)) {
    if (lejos) { acercar('-H1', estrecha() ? 1100 : 900); return texto(id); }
    if (id === '-S1') { E.local = 1 - E.local; mov['-S1'].a = 1 - E.local; luces(); return decir(E.local ? 'Mando local' : 'Mando remoto', E.local ? 'Las órdenes se dan desde este armario.' : 'Las órdenes llegan desde el centro de control. El armario ya no manda.'); }
    if (id === '-S2') { mov['-S2'].v = quieto ? 0 : 1; mov['-S2'].a = 0; return interruptor(false, true); }
    return texto(id);
  }
  if (id === '-TP1') { if (lejos) acercar(id, 1100); return mu(2) ? texto(id, !lejos) : decir('Teleprotección, apagada', 'Sube la palanca -F3 para devolverle la alimentación.'); }
  const t = /^(C\w+)_\d+$/.exec(id); if (t) { const q = mov[t[1]]; q.a = 1 - q.a; q.a ? texto('canaleta_100', 1) : decir('Canaleta cerrada', 'La tapa vuelve a su sitio.'); return pintar(); }
  if (/^R\d_/.test(id)) return texto('carril_100');
  if (id === 'bastidor' || /^U/.test(id)) { if (!E.puerta) return puerta(1); if (id === 'bastidor') return bastidor(E.bastidor ? 0 : 1); return texto('tapa_ciega_' + ent[id].pieza.slice(-2)); }
  texto(id);
}
const lz = render.domElement;
lz.addEventListener('pointerdown', e => { bajo = [e.clientX, e.clientY]; vuelo = null; });
lz.addEventListener('pointerup', e => { if (!bajo || Math.hypot(e.clientX - bajo[0], e.clientY - bajo[1]) > 7) { bajo = null; return; } bajo = null; if (!window.ARMARIO) return; const d = tocado(e); if (d) { pulsar(d); pintar(); } });
mandos.addEventListener('change', () => pintar(2));

/* ---------- ANIMACIÓN ---------- */
let antes = performance.now(), lento = 0.016, cuenta = 0;
function paso(ahora) {
  requestAnimationFrame(paso);
  const real = (ahora - antes) / 1000, dt = Math.min(0.05, real); antes = ahora;
  // orden de la maniobra: manilla, puerta y, con ella abierta, el bastidor; al cerrar, al revés
  const M = mov, bp = ['-BP1', '-BP2'];
  for (const b of bp) { const a = ent[b].abierto ? 1 : 0; M[b + 't'].a = a || M[b + 'p'].v > 0.01 ? 1 : 0; M[b + 'p'].a = a && M[b + 't'].v > 0.95 ? 1 : 0; }
  const recogido = bp.every(b => M[b + 't'].v < 0.01);
  M.manilla.a = E.puerta && M.puerta.v < 0.25 ? 1 : 0;
  M.puerta.a = E.puerta ? (M.manilla.v > 0.9 || M.puerta.v > 0.01 || quieto ? 1 : 0) : (M.bastidor.v > 0.01 ? M.puerta.a : 0);
  M.bastidor.a = E.bastidor && M.puerta.v > 0.97 && recogido ? 1 : E.bastidor && M.bastidor.v > 0 ? 1 : 0;
  let mueve = false;
  for (const m of Object.values(M)) if (m.v !== m.a) { m.v = quieto ? m.a : m.a > m.v ? Math.min(m.a, m.v + dt / m.t) : Math.max(m.a, m.v - dt / m.t); m.pon(s3(m.v)); mueve = true; }
  if (mueve) { sombra = true; if (mu(3)) dentro.intensity = 520 * (0.35 + 0.65 * M.puerta.v); pintar(2); }
  if (vuelo) { vuelo.k = Math.min(1, vuelo.k + dt / 1.3); const k = s3(vuelo.k); camara.position.lerpVectors(vuelo.p0, vuelo.p, k); mandos.target.lerpVectors(vuelo.t0, vuelo.t, k); if (vuelo.k === 1) vuelo = null; pintar(2); }
  mandos.update();
  if (sucio <= 0) { cuenta = 0; return; }        // nada se mueve: no se gasta batería
  sucio--;
  if (document.hasFocus() && real < 0.2) { lento = lento * 0.95 + real * 0.05; if (++cuenta > 50 && lento > 0.028 && render.getPixelRatio() > 1) { render.setPixelRatio(Math.max(1, render.getPixelRatio() * 0.75)); cuenta = 0; lento = 0.016; pintar(); } }
  detalle(); if (sombra) { render.shadowMap.needsUpdate = true; sombra = false; }
  render.render(escena, camara);
}
Promise.all([document.fonts.load('600 20px "Space Grotesk"').catch(() => 0), new Promise(r => setTimeout(r, 30))]).then(montar).then(() => {
  texto('armario'); medir(); ver('todo', true); window.ARMARIO = {E, mov, ent, reles, render, camara, mandos, pulsar, tocado, ver, pintar}; medir(); requestAnimationFrame(t => { antes = t; paso(t); }); traer();
}).catch(e => { $('pista').textContent = 'No se ha podido cargar el armario.'; throw e; });
}
