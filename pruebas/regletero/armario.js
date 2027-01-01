/* © Palleiro 2026 · PRUEBA: un trozo del armario L-1. El regletero que se toca, con carril, canaleta y magnetotérmicos en .glb.
   Ejes de trabajo (los de la familia de Revit): x a lo largo de la borna, y ancho, z altura sobre la chapa.
   El grupo «regletero» los gira para verlo como en un armario: carril horizontal y cables arriba y abajo. */
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);

/* ---------- CONFIGURACIÓN ---------- */
const FASES = ['IR', 'IS', 'IT', 'IN'];        // de izquierda a derecha
const RECORRIDO = 9;                           // mm que se desliza la corredera (criterio)
const X_TI = -22, X_RELE = 22;                 // eje de los espárragos y de las tomas de prueba
const Z_BARRA = 20.6;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEXTOS = {
  cuerpo: ['Cuerpo aislante', 'Se clava en el carril y separa esta borna de la siguiente.'],
  barraTI: ['Barra del lado del transformador', 'Aquí llega el cable que viene del parque.'],
  barraRele: ['Barra del lado del relé', 'De aquí sale el cable hacia la protección.'],
  corredera: ['Corredera', 'Une las dos barras. Al deslizarla, el circuito se corta a la vista.'],
  mando: ['Corredera', 'Une las dos barras. Al deslizarla, el circuito se corta a la vista.'],
  esparrago: ['Espárrago M4', 'Atraviesa el ojal del cable: aunque se afloje la tuerca, el hilo no se suelta.'],
  tuerca: ['Tuerca y arandela', 'Aprietan el terminal de ojal contra la barra.'],
  toma: ['Toma de prueba de 4 mm', 'Para el puente de cortocircuito o para medir sin soltar cables.'],
  puente: ['Puente de cortocircuito', 'Une las cuatro bornas por el lado del transformador: la corriente vuelve sin pasar por el relé.'],
  carril: ['Carril de 35 mm', 'El carril normalizado donde se clavan las bornas.'],
  tope: ['Tope final', 'Evita que las bornas se corran por el carril.'],
  canaleta: ['Canaleta ranurada', 'Recoge los cables y los reparte por el armario.'],
  cableTI: ['Cable del transformador', 'Viene del transformador de intensidad, en el parque.'],
  cableRele: ['Cable del relé', 'Lleva la corriente hasta la protección.'],
  automatico: ['Magnetotérmico de dos polos', 'Corta él solo si hay un cortocircuito o una sobrecarga.'],
  chapa: ['Placa de montaje', 'La chapa del fondo del armario.']
};

/* ---------- ESCENA ---------- */
const caja = document.getElementById('lienzo');
let render;
try { render = new T.WebGLRenderer({antialias: true}); }
catch (e) { document.getElementById('pista').textContent = 'Este navegador no puede dibujar en 3D.'; throw e; }
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.toneMapping = T.ACESFilmicToneMapping;
render.toneMappingExposure = 1.05;
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
caja.append(render.domElement);

const escena = new T.Scene();
escena.background = new T.Color('#171717');
escena.environment = new T.PMREMGenerator(render).fromScene(new T.RoomEnvironment(), 0.03).texture;
escena.environmentIntensity = 0.3;
const camara = new T.PerspectiveCamera(30, 1, 5, 4000);
const mandos = new T.OrbitControls(camara, render.domElement);
mandos.enableDamping = true; mandos.enablePan = false;
mandos.minDistance = 90; mandos.maxDistance = 1100;
mandos.minAzimuthAngle = -1.45; mandos.maxAzimuthAngle = 1.45;
mandos.minPolarAngle = 0.35; mandos.maxPolarAngle = 2.5;

// un foco, como en un estudio: lo de alrededor se va a negro
const sol = new T.SpotLight('#fff1dd', 5.2, 0, 0.62, 1, 0);
sol.position.set(-230, 420, 460); sol.target.position.set(-22, 105, 20); sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048); sol.shadow.camera.near = 200; sol.shadow.camera.far = 1300;
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.2;
escena.add(sol, sol.target);
escena.fog = new T.Fog('#171717', 300, 800);
const contra = new T.DirectionalLight('#a9c4dc', 0.5); contra.position.set(260, 40, 120); escena.add(contra);

/* ---------- MATERIALES ---------- */
const plastico = (c, r = 0.5) => new T.MeshPhysicalMaterial({color: c, roughness: r, clearcoat: 0.15, clearcoatRoughness: 0.5});
const metal = (c, r) => new T.MeshStandardMaterial({color: c, metalness: 1, roughness: r});
const MAT = {
  CUERPO: plastico('#6e7275', 0.55), MANDO: plastico('#f0b400', 0.38), METAL: metal('#d9d4c8', 0.3),
  CABLE: plastico('#161616', 0.45), COLLARIN: plastico('#2d6aa8', 0.4), MANGUITO: plastico('#f4f1e6', 0.6),
  CARRIL: metal('#c3ccd2', 0.4), CANALETA: plastico('#7b7f7e', 0.6), TOPE: plastico('#74787a', 0.55), HUECO: new T.MeshStandardMaterial({color: '#0c0c0c', roughness: 1}), SOMBRA: new T.MeshStandardMaterial({color: '#0c0c0c', roughness: 1})
};

for (const m of [MAT.METAL, MAT.CARRIL]) { m.envMap = escena.environment; m.envMapIntensity = 0.95; }

/* ---------- GEOMETRÍA ---------- */
// Contorno [x, z, curvatura] a puntos; la curvatura es la del DXF (tangente de un cuarto del ángulo)
function puntos(c) {
  const s = [];
  c.forEach(([x, y, b], i) => {
    const [X, Y] = c[(i + 1) % c.length];
    s.push(new T.Vector2(x, y));
    if (!b) return;
    const k = (1 / b - b) / 4, cx = (x + X) / 2 - (Y - y) * k, cy = (y + Y) / 2 + (X - x) * k;
    const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx), t = 4 * Math.atan(b), n = Math.max(4, Math.ceil(Math.abs(t) / 0.25));
    for (let j = 1; j < n; j++) s.push(new T.Vector2(cx + r * Math.cos(a + t * j / n), cy + r * Math.sin(a + t * j / n)));
  });
  return s;
}
const aXZ = new T.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0));   // dibujo en x-z, grueso en y
function extruir(contornos, y0, y1, canto = 0.18) {
  const f = new T.Shape(puntos(contornos[0]));
  f.holes = contornos.slice(1).map(c => new T.Path(puntos(c)));
  const g = new T.ExtrudeGeometry(f, {depth: y1 - y0 - 2 * canto, bevelEnabled: canto > 0, bevelSize: canto, bevelThickness: canto, bevelOffset: -canto, bevelSegments: 2, curveSegments: 10});
  return g.translate(0, 0, canto).applyMatrix4(aXZ).translate(0, y1, 0);
}
const girar = p => new T.LatheGeometry(p.map(([r, h]) => new T.Vector2(r, h)), 40).applyMatrix4(aXZ.clone().transpose().invert());
function malla(g, m, tipo, dato = {}) {
  const o = new T.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  o.userData = {tipo, ...dato};
  return o;
}
const bloque = (x0, x1, y0, y1, z0, z1, m, tipo, dato) => {
  const o = malla(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, tipo, dato);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return o;
};
function rotulo(texto, ancho, alto, fondo = '#f6f4ec', tam = 0.62) {
  const c = document.createElement('canvas'), k = 256 / Math.max(ancho, alto);
  c.width = Math.round(ancho * k); c.height = Math.round(alto * k);
  const x = c.getContext('2d');
  x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let t = c.height * tam;
  x.font = `600 ${t}px "Space Grotesk",Arial,sans-serif`;
  const w = x.measureText(texto).width; if (w > c.width * 0.86) { t *= c.width * 0.86 / w; x.font = `600 ${t}px "Space Grotesk",Arial,sans-serif`; }
  x.fillText(texto, c.width / 2, c.height * 0.54);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry(ancho, alto), new T.MeshStandardMaterial({map: tx, roughness: 0.6}));
}

const regletero = new T.Group();
// x de la borna hacia arriba, y hacia la izquierda, z hacia quien mira
regletero.matrixAutoUpdate = false;
regletero.matrix.makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1));
escena.add(regletero);

const geo = {
  ext: BORNA.extrusiones.map(e => ({...e, g: extruir(e.contornos, e.y0, e.y1, e.material === 'CUERPO' ? 0.15 : 0.22)})),
  rev: BORNA.revoluciones.map(r => ({...r, g: girar(r.perfil)})),
  ranura: new T.BoxGeometry(4.6, 0.7, 0.5),
  hexa: new T.CylinderGeometry(4.04, 4.04, 3.2, 6),
  tornillo: new T.CylinderGeometry(2.55, 2.55, 0.3, 32)
};
// hacia dónde se va cada pieza al separarla [x, y, z] en mm
const SEPARAR = {
  cuerpo: [0, 0, 0], barraTI: [-5, 34, 0], barraRele: [5, 34, 0], corredera: [0, 62, 0], mando: [0, 62, 12],
  esparragoTI: [-5, 34, 8], esparragoRele: [5, 34, 8], tuercaTI: [-5, 34, 24], tuercaRele: [5, 34, 24], tomaTI: [-5, 34, 32], tomaRele: [5, 34, 32]
};
const TIPO = p => p.replace(/^(esparrago|tuerca|toma)(TI|Rele)$/, '$1');

const bornas = [];
function crearBorna(i) {
  const g = new T.Group(), piezas = [];
  const pon = (o, pieza, x = 0) => { o.position.x += x; piezas.push({o, pieza, base: o.position.clone()}); g.add(o); };
  geo.ext.forEach(e => pon(malla(e.g, MAT[e.material], TIPO(e.pieza), {borna: i}), e.pieza));
  geo.rev.forEach((r, n) => {
    const o = malla(r.g, MAT[r.material], TIPO(r.pieza), {borna: i});
    o.position.y = BORNA.eje;
    if (r.pieza.startsWith('tuerca')) { const h = malla(geo.hexa, MAT.METAL, 'tuerca', {borna: i}); h.rotation.set(Math.PI / 2, i * 0.4 + n, 0); h.position.z = 24.4; o.add(h); }
    pon(o, r.pieza, r.x);
  });
  // numeración: una chapita sobre la caja central
  const base = bloque(10.4, 16, 2, 12.9, 31, 32.2, MAT.CUERPO, 'cuerpo', {borna: i}); pon(base, 'cuerpo');
  const t = rotulo(String(i + 1), 9.6, 4.8, '#f6f4ec', 0.9);
  t.position.set(13.2, BORNA.eje, 32.3); t.rotation.z = -Math.PI / 2; t.userData = {tipo: 'cuerpo', borna: i}; t.receiveShadow = true; pon(t, 'cuerpo');
  g.position.y = (FASES.length - 1 - i) * BORNA.paso;
  regletero.add(g);
  return {g, piezas, abierta: 0, abiertaA: 0, sube: 0};
}
FASES.forEach((f, i) => bornas.push(crearBorna(i)));
const ANCHO = FASES.length * BORNA.paso;

/* Carril, topes y placa */
const Y0 = -260, Y1 = ANCHO + 210;
const TOPE = [[[-26.5, 2, 0], [-26.5, 30, 0.35], [-22, 36, 0], [20, 36, 0.35], [27, 30, 0], [27, 2, 0], [18.6, 2, 0], [18.6, 9, 0], [-18.6, 9, 0], [-18.6, 2, 0]]];
// solo el tope de la derecha: el de la izquierda y la tapa se quitan para ver el interior
for (const [y0, y1] of [[-10.2, -0.2]]) {
  regletero.add(malla(extruir(TOPE, y0, y1, 0.5), MAT.TOPE, 'tope'));
  const t = new T.Mesh(geo.tornillo, MAT.METAL); t.rotation.x = Math.PI / 2; t.position.set(0, (y0 + y1) / 2, 36.1); t.userData = {tipo: 'tope'}; regletero.add(t);
  const s = new T.Mesh(geo.ranura, MAT.HUECO); s.position.set(0, (y0 + y1) / 2, 36.1); s.rotation.z = 1.9; regletero.add(s);
}
const nombre = rotulo('-X1', 17, 8, '#f2c230', 0.72);
nombre.position.set(14, -5.2, 36.15); nombre.scale.setScalar(0.56); nombre.rotation.z = -Math.PI / 2;
regletero.add(nombre);

function grano() {                             // chapa galvanizada: manchas suaves
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const g = 105 + Math.random() * 70 | 0; x.fillStyle = `rgba(${g},${g},${g},.22)`; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 16, 3 + Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 8); return t;
}
const placa = bloque(-700, 900, -1300, 1300, -2, 0, new T.MeshStandardMaterial({color: '#7d8287', metalness: 0.6, roughness: 1, roughnessMap: grano()}), 'chapa');
placa.castShadow = false; regletero.add(placa);
const FONDO = [MAT.CARRIL, MAT.CANALETA, MAT.SOMBRA, MAT.TOPE, placa.material];   // se apaga al separar las piezas


/* Piezas de Astra (.glb): carril, canaleta con tapa y magnetotérmicos */
const AUTOS = [
  ['-F1', 'protección principal, 125 V de continua', 'El relé de distancia se queda sin alimentación y deja de proteger la línea. Salta una alarma.'],
  ['-F2', 'respaldo y control, 125 V de continua', 'Se apaga el relé de respaldo y se pierde el mando de la posición. Salta una alarma.'],
  ['-F3', 'teleprotección, 125 V de continua', 'Se corta el aviso con la subestación del otro extremo de la línea. Salta una alarma.'],
  ['-F4', 'auxiliares, 220 V de alterna', 'Se apagan la luz, la calefacción y el enchufe del armario. La protección sigue viva.']];
const Y_AUTO = 210, armario = new T.Group(), autos = AUTOS.map(() => ({a: 0, b: 0})), tapas = []; let tapaA = 0, tapaK = 0;
escena.add(armario);
Promise.all(Object.entries(PIEZAS).map(([n, b]) => new Promise(ok => new T.GLTFLoader().parse(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, '', g => ok([n, g.scene]))))).then(L => {
  const G = Object.fromEntries(L), TIPOS = {carril_100: 'carril', canaleta_100: 'canaleta', magnetotermico_2P: 'automatico'};
  for (const s of Object.values(G)) s.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (!FONDO.includes(m)) FONDO.push(m); if (m.metalness > 0.9) { m.envMap = escena.environment; m.envMapIntensity = 0.95; } });
  const pon = (n, x, y, z, dato = {}) => { const o = G[n].clone(); o.scale.setScalar(1000); o.position.set(x, y, z); o.traverse(q => { q.userData = {tipo: TIPOS[n], ...dato}; }); armario.add(o); return o; };
  for (let x = -350; x <= 350; x += 100) {
    pon('carril_100', x, 0, 0); pon('carril_100', x, Y_AUTO, 0);
    for (const y of [-104, 104, 316]) tapas.push(pon('canaleta_100', x, y, 0).getObjectByName('tapa'));
  }
  AUTOS.forEach(([n], i) => {
    const x = -16 + (i - 1.5) * 35; autos[i].palanca = pon('magnetotermico_2P', x, Y_AUTO, 7.5, {auto: i}).getObjectByName('palanca');
    const t = rotulo(n, 15, 5, '#f2c230', 0.86); t.position.set(x, Y_AUTO + 25.6, 51.7); t.userData = {tipo: 'automatico', auto: i}; armario.add(t); FONDO.push(t.material);
  });
});

/* Cables con puntera y manguito numerado */
const caminos = [];
FASES.forEach((f, i) => {
  const y = bornas[i].g.position.y + BORNA.eje;
  for (const lado of [-1, 1]) {
    const x0 = lado * 22, g = new T.Group(), tipo = lado < 0 ? 'cableTI' : 'cableRele';
    const azar = Math.sin(i * 12.9 + lado * 4.1), Z = 23.3;  // ningún cable igual a otro
    const curva = new T.CatmullRomCurve3([V(x0 + lado * 15, y, Z), V(x0 + lado * 32, y, Z), V(x0 + lado * (44 + azar * 2), y + azar * 1.1, 26 + azar * 2.4), V(lado * 84, y, 25 + azar * 1.5), V(lado * 100, y + azar * 3, 22)]);
    g.add(malla(new T.TubeGeometry(curva, 60, 1.9, 16), MAT.CABLE, tipo, {borna: i}));
    const revX = (p, m) => { const o = malla(new T.LatheGeometry(p.map(([r, h]) => new T.Vector2(r, h)), 24), m, tipo, {borna: i}); o.rotation.z = lado * -Math.PI / 2; o.position.set(x0, y, Z); g.add(o); return o; };
    // terminal de ojal M4: paleta con su taladro, caña y collarín
    const s = new T.Shape(); const n = 24; for (let q = 0; q <= n; q++) { const w = 0.5 + q / n * (2 * Math.PI - 1); s[q ? 'lineTo' : 'moveTo'](lado * 4 * Math.cos(w), 4 * Math.sin(w)); } s.lineTo(lado * 7, -1.9); s.lineTo(lado * 7, 1.9);
    const ag = new T.Path(); ag.absarc(0, 0, 2.15, 0, 2 * Math.PI, true); s.holes.push(ag);
    const oj = malla(new T.ExtrudeGeometry(s, {depth: 0.7, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelOffset: -0.12, bevelSegments: 1, curveSegments: 24}), MAT.METAL, tipo, {borna: i}); oj.position.set(x0, y, 21.14); g.add(oj);
    revX([[0, 6.2], [1.2, 6.2], [2, 7.6], [2, 10], [0, 10]], MAT.METAL);
    revX([[0, 9.4], [2.5, 9.4], [2.7, 9.8], [2.7, 17.5], [2.2, 18.2], [0, 18.2]], MAT.COLLARIN);
    revX([[1.95, 20], [2.5, 20], [2.5, 29], [1.95, 29]], MAT.MANGUITO);
    const t = rotulo(f, 7.4, 3.6, '#f4f1e6', 1.05); t.position.set(x0 + lado * 24.5, y, Z + 2.56); t.scale.set(0.72, 0.9, 1);
    g.add(t);
    regletero.add(g);
    bornas[i][lado < 0 ? 'cableTI' : 'cableRele'] = {g, lado};
  }
  const l = (...p) => p;
  const llega = [V(-98, y, 24), V(-84, y, 25), V(-66, y, 26), V(-54, y, 23.3), V(-38, y, 23.3)];
  caminos.push({
    entero: new T.CatmullRomCurve3([...llega, V(-27, y, 22), V(-14, y, Z_BARRA), V(2, y, 22), V(14, y, Z_BARRA), V(27, y, 22), V(38, y, 23.3), V(54, y, 23.3), V(66, y, 26), V(84, y, 25), V(98, y, 24)], false, 'catmullrom', 0.2),
    corto: new T.CatmullRomCurve3([...llega, V(X_TI - 1, y, 24), V(X_TI, y, 30), V(X_TI, y, 48), V(X_TI, y, 59), V(X_TI, y - 3, 60.7), V(X_TI, BORNA.eje + 2, 60.7)], false, 'catmullrom', 0.1)
  });
});

/* Puente de cortocircuito de cuatro polos */
const puente = new T.Group();
for (let i = 0; i < 4; i++) {
  const c = malla(new T.CylinderGeometry(1.95, 1.95, 16, 24), MAT.METAL, 'puente'); c.rotation.x = Math.PI / 2; c.position.set(X_TI, BORNA.eje + i * BORNA.paso, 49.2); puente.add(c);
}
puente.add(malla(extruir([[[X_TI - 4.5, 51.2, 0], [X_TI - 4.5, 61.2, -0.2], [X_TI - 2.5, 63.2, 0], [X_TI + 2.5, 63.2, -0.2], [X_TI + 4.5, 61.2, 0], [X_TI + 4.5, 51.2, 0]]], 2.5, ANCHO - 0.5, 0.5), MAT.MANDO, 'puente'));
regletero.add(puente);

/* Corriente alterna: bolitas que van y vienen, cada fase a 120 grados de la anterior.
   En el neutro se quedan quietas: con la carga equilibrada la suma es cero. */
const N = 20, luz = new T.MeshBasicMaterial({color: '#ffb340', transparent: true, opacity: 0.95, toneMapped: false});
const bolas = FASES.map(() => { const m = new T.InstancedMesh(new T.SphereGeometry(1, 12, 10), luz, N * 2); m.frustumCulled = false; m.raycast = () => {}; regletero.add(m); return m; });

/* Arco cuando se abre sin el puente */
const arco = new T.Group(); arco.visible = false;
const luzArco = new T.PointLight('#9fc4ff', 0, 160, 1.4); luzArco.position.set(9, ANCHO + 6, 40); arco.add(luzArco);
const rayos = FASES.map((f, i) => { const g = new T.BufferGeometry().setFromPoints(Array.from({length: 9}, () => V(0, 0, 0))); const r = new T.Line(g, new T.LineBasicMaterial({color: '#dcebff', toneMapped: false})); r.frustumCulled = false; arco.add(r); return r; });
regletero.add(arco);

/* ---------- ESTADO ---------- */
const E = {puente: 0, sacada: -1, piezas: 0, corriente: true};
const $ = id => document.getElementById(id);
const alguna = () => bornas.some(b => b.abiertaA), todas = () => bornas.every(b => b.abiertaA);
let aviso = 0;
function decir(titulo, texto, peligro = false) {
  $('estado').classList.toggle('peligro', peligro);
  $('estado').querySelector('strong').textContent = titulo;
  $('estado').querySelector('span').textContent = texto;
}
const enPeligro = () => E.corriente && !E.puente && alguna();
function refrescar() {
  $('b-puente').textContent = E.puente ? 'Quitar el puente' : 'Poner el puente';
  $('b-abrir').textContent = alguna() ? 'Cerrar las correderas' : 'Abrir las correderas';
  $('b-sacar').textContent = E.sacada >= 0 ? 'Devolverla al carril' : 'Sacar una borna';
  $('b-piezas').hidden = E.sacada < 0;
  $('b-piezas').textContent = E.piezas ? 'Juntar las piezas' : 'Separar las piezas';
  $('b-puente').hidden = $('b-abrir').hidden = E.sacada >= 0;
  arco.visible = enPeligro();
  $('pista').textContent = E.sacada < 0 ? 'Gira con el dedo. Toca las palancas, las correderas o una tapa.' : 'Arrastra para girar. Toca una pieza.';
  if (E.sacada >= 0) decir('Borna ' + (E.sacada + 1) + ', fuera del carril', E.piezas ? 'Toca una pieza para saber qué hace.' : 'En servicio no se saca nunca así: antes se deja el circuito sin corriente, como aquí.');
  else if (enPeligro()) decir('¡Peligro! Transformador con el secundario abierto', 'La corriente no tiene por dónde volver y aparece una tensión peligrosa. Cierra la corredera y pon antes el puente.', true);
  else if (E.puente && todas()) decir('Relé aislado', 'La corriente vuelve por el puente. Ya se puede probar el relé sin tocar el transformador.');
  else if (E.puente) decir('Transformador cortocircuitado', 'La corriente vuelve por el puente. Ahora sí se pueden abrir las correderas.');
  else decir('El relé está midiendo', 'La corriente entra por abajo, desde el transformador, y sale por arriba hacia el relé.');
}
const mover = (i, v) => { bornas[i].abiertaA = v; };
function sacar(i) {
  E.sacada = i; E.piezas = 0; E.corriente = i < 0; E.puente = 0; bornas.forEach((b, k) => mover(k, 0));
  encuadrar(); refrescar();
}
$('b-puente').onclick = () => { E.puente = E.puente ? 0 : 1; refrescar(); };
$('b-abrir').onclick = () => { const v = alguna() ? 0 : 1; bornas.forEach((b, i) => mover(i, v)); refrescar(); };
$('b-sacar').onclick = () => sacar(E.sacada >= 0 ? -1 : elegida);
$('b-piezas').onclick = () => { E.piezas = E.piezas ? 0 : 1; encuadrar(); refrescar(); };

/* ---------- CÁMARA ---------- */
let vuelo = null, elegida = 0;
const cabe = d => d * Math.max(1, Math.min(2.1, 1.12 / camara.aspect));
function encuadrar(ya) {
  const t = V(0, 0, 0), dir = V(-0.62, 0.3, 1);
  let d;
  if (E.sacada < 0) { t.set(camara.aspect < 1 ? -16 : -60, camara.aspect < 1 ? 128 : 116, 30); d = camara.aspect < 1 ? 960 : 880; }
  else { const y = (FASES.length - 1 - E.sacada) * BORNA.paso + 46; t.set(-y - (E.piezas ? 26 : 7), 2, E.piezas ? 118 : 102); d = (E.piezas ? 290 : 240) * (camara.aspect < 1 ? 1.55 : 1); dir.set(-1, 0.34, 0.72); }
  const fin = {t, p: dir.normalize().multiplyScalar(d).add(t)};
  if (ya || quieto) { camara.position.copy(fin.p); mandos.target.copy(fin.t); } else vuelo = {p0: camara.position.clone(), t0: mandos.target.clone(), ...fin, k: 0};
}
function medir() {
  const w = innerWidth, h = innerHeight;
  render.setSize(w, h); camara.aspect = w / h;
  // el dibujo se centra en el hueco entre el título y el panel
  const alto = $('panel').offsetHeight, arriba = w < 700 ? 150 : 0;
  camara.setViewOffset(w, h, 0, (alto - arriba) / 2, w, h);
  camara.updateProjectionMatrix();
}
addEventListener('resize', () => { medir(); if (!vuelo) encuadrar(true); });

/* ---------- TOCAR ---------- */
const rayo = new T.Raycaster(); let bajo = null;
function tocado(e) {
  rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camara);
  const r = rayo.intersectObjects([...regletero.children, ...armario.children], true).find(r => r.object.visible && r.object.userData.tipo);
  return r && r.object.userData;
}
const lz = render.domElement;
lz.addEventListener('pointerdown', e => { bajo = [e.clientX, e.clientY]; vuelo = null; });
lz.addEventListener('pointerup', e => {
  if (!bajo || Math.hypot(e.clientX - bajo[0], e.clientY - bajo[1]) > 7) return;
  const d = tocado(e); bajo = null;
  if (!d) return;
  if (d.borna !== undefined) elegida = d.borna;
  if (d.auto !== undefined && E.sacada < 0) { const q = autos[d.auto], [n, que, si] = AUTOS[d.auto]; q.a = 1 - q.a; if (q.a) decir(n + ' abierto: ' + que, si); else decir(n + ' conectado', 'Alimenta ' + que + '.'); return; }
  if (d.tipo === 'canaleta' && E.sacada < 0) { tapaA = 1 - tapaA; }
  if ((d.tipo === 'mando' || d.tipo === 'corredera') && E.sacada < 0) { mover(d.borna, bornas[d.borna].abiertaA ? 0 : 1); refrescar(); return; }
  if (d.tipo === 'puente') { E.puente = 0; refrescar(); return; }
  if (enPeligro()) return;
  const [a, b] = TEXTOS[d.tipo];
  decir(a + (d.borna !== undefined && E.sacada < 0 ? ' · borna ' + (d.borna + 1) + ', ' + FASES[d.borna] : ''), b);
});
lz.addEventListener('pointermove', e => { if (!e.buttons && e.pointerType === 'mouse') { const d = tocado(e); lz.style.cursor = d && (d.tipo === 'mando' || d.tipo === 'corredera' || d.tipo === 'puente' || d.auto !== undefined || d.tipo === 'canaleta') ? 'pointer' : ''; } });

/* ---------- RÓTULOS DE LAS PIEZAS ---------- */
const ROT = {cuerpo: ['Cuerpo', [0, 2, 12]], barraTI: ['Barra del transformador', [-9, 7, 20]], barraRele: ['Barra del relé', [27, 7, 20]], mando: ['Corredera', [3, 7, 27]], tuercaTI: ['Tuerca M4', [0, 0, 25]], esparragoRele: ['Espárrago', [0, 0, 32]], tomaRele: ['Toma de prueba', [0, 0, 48]]};
const rotulos = Object.entries(ROT).map(([pieza, [t, p]]) => { const e = document.createElement('b'); e.textContent = t; e.className = pieza; e.style.display = 'none'; $('rotulos').append(e); return {pieza, e, p: V(...p)}; });

/* ---------- ANIMACIÓN ---------- */
const suave = (a, b, dt, v = 6) => quieto ? b : Math.abs(a - b) < 0.0005 ? b : a + (b - a) * (1 - Math.exp(-v * dt));
let antes = performance.now(), sep = 0, pu = 0, tiempo = 0, lento = 0.016, cuenta = 0;
const m4 = new T.Matrix4(), P = V(0, 0, 0);
function paso(ahora) {
  const real = (ahora - antes) / 1000, dt = Math.min(0.05, real); antes = ahora; tiempo += dt;
  // si el aparato va justo, menos puntos por pulgada y sigue fluido
  if (document.hasFocus() && real < 0.2) { lento = lento * 0.95 + real * 0.05; if (++cuenta > 60 && lento > 0.028 && render.getPixelRatio() > 1) { render.setPixelRatio(Math.max(1, render.getPixelRatio() * 0.75)); cuenta = 0; lento = 0.016; } }
  if (vuelo) {
    vuelo.k = Math.min(1, vuelo.k + dt / 1.1); const k = vuelo.k * vuelo.k * (3 - 2 * vuelo.k);
    camara.position.lerpVectors(vuelo.p0, vuelo.p, k); mandos.target.lerpVectors(vuelo.t0, vuelo.t, k);
    if (vuelo.k === 1) vuelo = null;
  }
  for (const q of autos) { q.b = suave(q.b, q.a, dt, 14); if (q.palanca) q.palanca.rotation.x = q.b * 52 * Math.PI / 180; }
  tapaK = suave(tapaK, tapaA, dt, 5); for (const t of tapas) { t.position.z = 0.0784 + tapaK * 0.06; t.visible = tapaK < 0.97; }
  pu = suave(pu, E.puente, dt); puente.position.z = (1 - pu) * 60; puente.visible = pu > 0.01;
  sep = suave(sep, E.sacada >= 0 ? E.piezas : 0, dt, 4);
  bornas.forEach((b, i) => {
    b.abierta = suave(b.abierta, b.abiertaA, dt, 9);
    const fuera = E.sacada === i ? 1 : 0;
    b.sube = suave(b.sube, fuera, dt, 4);
    b.g.position.z = b.sube * 82; b.g.position.y = (FASES.length - 1 - i) * BORNA.paso + Math.max(0, b.sube - 0.35) / 0.65 * 46;
    for (const c of [b.cableTI, b.cableRele]) c.g.position.x = c.lado * Math.min(1, b.sube * 3) * 15;
    b.piezas.forEach(({o, pieza, base}) => {
      const s = SEPARAR[pieza], k = E.sacada === i || b.sube > 0.02 ? sep : 0;
      o.position.set(base.x + s[0] * k - (pieza === 'mando' || pieza === 'corredera' ? b.abierta * RECORRIDO : 0), base.y + s[1] * k, base.z + s[2] * k);
    });
  });
  // corriente
  const w = quieto ? 0.8 : tiempo * 2.6;
  bolas.forEach((m, i) => {
    const corta = pu > 0.9, viva = E.corriente && (corta || !bornas[i].abiertaA);
    m.visible = viva; if (!viva) return;
    const c = corta ? caminos[i].corto : caminos[i].entero, L = c.getLength(), va = i === 3 ? 0 : 7 * Math.sin(w - i * 2 * Math.PI / 3);
    for (let j = 0; j < N; j++) {
      const s = j * 11 + 5 + va, ok = s > 0 && s < L;
      if (ok) c.getPointAt(s / L, P);
      const dentro = P.x > -30 && P.x < 30, r = ok ? 1.25 : 0;
      // por fuera van sobre el cable, para que se vean
      m4.makeScale(r, r, r).setPosition(P.x, P.y, P.z + (dentro ? (P.z > 50 ? 3 : 2.6) : 1.9)); m.setMatrixAt(j, m4);
      m4.makeScale(0, 0, 0); m.setMatrixAt(j + N, m4);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  if (arco.visible) {
    luzArco.intensity = quieto ? 1500 : 500 + Math.random() * 3000;
    rayos.forEach((r, i) => {
      r.visible = !!bornas[i].abiertaA; if (!r.visible) return;
      const a = r.geometry.attributes.position, y = bornas[i].g.position.y;
      for (let j = 0; j < 9; j++) { const q = j / 8, n = quieto || j % 8 === 0 ? 0 : 1; a.setXYZ(j, 1.6 + q * 3.2, y + 7.5 + n * (Math.random() - .5) * 3, 22.6 + n * (Math.random() - .2) * 3.4); }
      a.needsUpdate = true;
    });
  }
  mandos.update();
  const lj = camara.position.distanceTo(mandos.target); escena.fog.near = lj + 130 - sep * 106; escena.fog.far = lj + 800 - sep * 715;
  const ver = E.piezas && sep > 0.85, queda = 1 - Math.min(1, sep * 1.2);
  if (queda !== FONDO.queda) { FONDO.queda = queda; FONDO.forEach(m => { m.transparent = queda < 1; m.opacity = queda; m.visible = queda > 0; }); }
  render.render(escena, camara);
  rotulos.forEach(({pieza, e, p}) => {
    e.style.display = ver ? '' : 'none'; if (!ver) return;
    const z = bornas[E.sacada].piezas.find(q => q.pieza === pieza).o;
    P.copy(p).applyMatrix4(z.matrixWorld).project(camara);
    const x = Math.min(innerWidth - e.offsetWidth - 8, Math.max(8, (P.x + 1) / 2 * innerWidth + 10)), y = (1 - P.y) / 2 * innerHeight - 12;
    e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
  });
  requestAnimationFrame(paso);
}
function empezar() { refrescar(); medir(); encuadrar(true); requestAnimationFrame(paso); }
window.BORNA_PRUEBA = {E, bornas, sacar, render, autos, camara, mandos};
empezar();
}
