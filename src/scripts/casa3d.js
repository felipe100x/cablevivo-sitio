// Casa eléctrica en 3D (29 dic 2026). Modelo propio hecho con piezas
// simples; three.js (MIT) se descarga solo cuando la sección se acerca a
// la pantalla. Se dibuja solo cuando algo cambia: quieta, no gasta batería.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial,
  BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ConeGeometry, PlaneGeometry, ExtrudeGeometry, Shape,
  DirectionalLight, HemisphereLight, PointLight, Vector3, PCFSoftShadowMap, SRGBColorSpace,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = { marino: 0x0b1f3a, crema: 0xf5f1e8, dorado: 0xd4a017, muro: 0xefe8d8, muro2: 0xe3dac6, piso: 0xd9cdb4, linea: 0x33445e, suelo: 0xd8ccb2, gris: 0xb9c0c9 };

export function montar(caja, alElegir) {
  const lienzo = caja.querySelector('canvas');
  const r = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.outputColorSpace = SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap;
  const e = new Scene();
  const cam = new PerspectiveCamera(26, 1, 1, 80);
  const mats = {};
  const mat = (c) => (mats[c] ??= new MeshLambertMaterial({ color: c }));
  const pieza = (geo, c, x, y, z, p = e) => {
    const m = new Mesh(geo, typeof c === 'number' ? mat(c) : c);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
  };
  // x, y, z = centro de la base
  const bloque = (w, h, d, c, x, y, z, p, radio = 0) =>
    pieza(radio ? new RoundedBoxGeometry(w, h, d, 3, radio) : new BoxGeometry(w, h, d), c, x, y + h / 2, z, p);
  const tubo = (ra, h, c, x, y, z, p, rb = ra) => pieza(new CylinderGeometry(rb, ra, h, 28), c, x, y + h / 2, z, p);
  const grupo = (x, y, z, giro = 0) => { const g = new Group(); g.position.set(x, y, z); g.rotation.y = giro; e.add(g); return g; };

  // Terreno, piso y muros (corte de casa: sin techo ni muro frontal)
  bloque(17.2, 0.3, 8.2, C.suelo, 1.15, -0.5, 0.45, e, 0.14);
  bloque(8.2, 0.2, 5.4, C.piso, -1, -0.2, 0, e);
  bloque(8.4, 2.7, 0.18, C.muro, -1, 0, -2.6, e);
  bloque(0.18, 2.7, 5.2, C.muro2, -5.1, 0, 0, e);
  bloque(0.14, 2.7, 2.3, C.muro2, -0.6, 0, -1.4, e);
  bloque(8.4, 0.1, 0.24, C.marino, -1, 2.7, -2.6, e);
  bloque(0.24, 0.1, 5.38, C.marino, -5.1, 2.7, 0.02, e);
  bloque(0.2, 0.1, 2.36, C.marino, -0.6, 2.7, -1.4, e);
  for (let i = 0; i < 8; i++) bloque(8, 0.012, 0.03, C.muro2, -1, 0, -2 + i * 0.62, e);
  // ventana del muro izquierdo
  bloque(0.06, 1.1, 1.5, C.marino, -5, 1, 0.9, e); bloque(0.08, 0.94, 0.62, C.crema, -4.99, 1.08, 0.53, e); bloque(0.08, 0.94, 0.62, C.crema, -4.99, 1.08, 1.27, e);

  // Cocina (izquierda): mueble, refrigerador, hervidor
  bloque(2.5, 0.85, 0.65, C.crema, -3.15, 0, -2.15, e, 0.04); bloque(2.6, 0.07, 0.72, C.marino, -3.15, 0.85, -2.13, e);
  [-3.95, -3.15, -2.35].forEach((x) => bloque(0.02, 0.6, 0.02, C.linea, x + 0.3, 0.14, -1.81, e));
  bloque(0.75, 1.85, 0.7, C.gris, -1.25, 0, -2.12, e, 0.06); bloque(0.05, 0.5, 0.05, C.marino, -1.52, 1.15, -1.75, e); bloque(0.74, 0.02, 0.02, C.linea, -1.25, 1.05, -1.76, e);
  // Mesa y sillas
  bloque(1.7, 0.08, 1, C.marino, -3.2, 0.72, 0.75, e, 0.03);
  [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]].forEach(([a, b]) => tubo(0.035, 0.72, C.marino, -3.2 + a, 0, 0.75 + b));
  [-0.45, 0.45].forEach((a) => { bloque(0.46, 0.06, 0.42, C.muro2, -3.2 + a, 0.42, 1.62, e, 0.02); bloque(0.46, 0.5, 0.05, C.muro2, -3.2 + a, 0.48, 1.84, e, 0.02); tubo(0.03, 0.42, C.linea, -3.2 + a, 0, 1.62); });
  // Living (derecha): sofá, alfombra, mesa de tele
  bloque(2.7, 0.02, 1.7, C.crema, 1.35, 0, 0.75, e);
  bloque(2.1, 0.38, 0.85, C.linea, 1.35, 0.08, 1.55, e, 0.1); bloque(2.1, 0.5, 0.24, C.linea, 1.35, 0.36, 1.9, e, 0.1); [0.35, 2.35].forEach((x) => bloque(0.22, 0.34, 0.85, C.linea, x, 0.36, 1.55, e, 0.09));
  bloque(1.5, 0.4, 0.42, C.crema, 2.35, 0.02, -2.2, e, 0.03); bloque(1.25, 0.72, 0.06, C.marino, 2.35, 0.5, -2.2, e, 0.03);

  const luzMat = new MeshBasicMaterial({ color: 0xffe9b0 });
  const luces = [];
  const lampara = (x, z) => {
    tubo(0.012, 0.85, C.marino, x, 1.95, z); pieza(new ConeGeometry(0.34, 0.26, 28, 1, true), new MeshLambertMaterial({ color: C.marino, side: 2 }), x, 1.92, z);
    const b = pieza(new SphereGeometry(0.11, 20, 14), luzMat, x, 1.83, z); b.castShadow = false;
    const l = new PointLight(0xffd98a, 3.2, 6, 1.6); l.position.set(x, 1.6, z); e.add(l); luces.push(l);
  };
  lampara(-3.2, 0.75); lampara(1.35, 0.6);

  // Tablero eléctrico, en el muro que divide
  const tab = grupo(0.62, 1.02, -2.46);
  bloque(0.78, 1, 0.12, C.marino, 0, 0, 0, tab, 0.04); bloque(0.64, 0.84, 0.03, C.crema, 0, 0.08, 0.06, tab);
  const palancas = [];
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { bloque(0.12, 0.26, 0.05, C.marino, -0.21 + i * 0.14, 0.55 - f * 0.36, 0.08, tab); palancas.push(bloque(0.06, 0.1, 0.06, f || i ? C.crema : C.dorado, -0.21 + i * 0.14, 0.67 - f * 0.36, 0.11, tab)); }
  // Enchufe con estufa
  const enc = grupo(-0.5, 0.42, -0.75, Math.PI / 2);
  bloque(0.34, 0.24, 0.05, C.crema, 0, 0, 0.02, enc, 0.02); [-0.08, 0, 0.08].forEach((x) => pieza(new SphereGeometry(0.022, 10, 8), C.marino, x, 0.12, 0.055, enc));
  const estufa = grupo(0.05, 0, -1.55, Math.PI / 2);
  bloque(0.8, 0.62, 0.22, C.marino, 0, 0.06, 0, estufa, 0.05);
  const calor = new MeshBasicMaterial({ color: 0xffb52e }), frio = new MeshBasicMaterial({ color: C.linea });
  const barras = [0.2, 0.36, 0.52].map((y) => { const m = pieza(new CylinderGeometry(0.025, 0.025, 0.62, 12), calor, 0, y, 0.12, estufa); m.rotation.z = Math.PI / 2; m.castShadow = false; return m; });
  // Hervidor
  tubo(0.13, 0.24, C.dorado, -3.6, 0.92, -2.12, e, 0.1); pieza(new TorusGeometry(0.09, 0.018, 8, 18), C.marino, -3.46, 1.05, -2.12);

  // Estacionamiento con paneles y cargador
  bloque(4, 0.12, 5.2, C.gris, 5.35, -0.2, 0.1, e); bloque(0.16, 2.35, 5, C.muro, 3.3, 0, 0, e);
  [[7.1, -2.2], [7.1, 2.3]].forEach(([x, z]) => bloque(0.12, 2.3, 0.12, C.marino, x, -0.1, z, e));
  const techo = grupo(5.2, 2.45, 0.05); techo.rotation.x = 0.13;
  bloque(4.3, 0.1, 5.2, C.crema, 0, 0, 0, techo);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    bloque(1.2, 0.05, 2, C.marino, -1.32 + i * 1.32, 0.12, -1.1 + j * 2.2, techo);
    for (let k = 1; k < 4; k++) bloque(1.2, 0.006, 0.02, C.linea, -1.32 + i * 1.32, 0.172, -2.1 + j * 2.2 + k * 0.5, techo);
    bloque(0.02, 0.006, 2, C.linea, -1.32 + i * 1.32, 0.172, -1.1 + j * 2.2, techo);
  }
  const auto = grupo(5.35, 0, 0.5);
  const perfil = new Shape(); perfil.moveTo(-1.75, 0.3); perfil.lineTo(-1.78, 0.72); perfil.quadraticCurveTo(-1.5, 0.86, -0.95, 0.9); perfil.lineTo(-0.45, 1.32); perfil.quadraticCurveTo(0.3, 1.42, 0.95, 1.3); perfil.lineTo(1.5, 0.92); perfil.quadraticCurveTo(1.78, 0.88, 1.76, 0.5); perfil.lineTo(1.74, 0.3);
  const carro = new Mesh(new ExtrudeGeometry(perfil, { depth: 1.24, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3, curveSegments: 10 }), mat(C.dorado));
  carro.rotation.y = Math.PI / 2; carro.position.set(-0.62, 0, 0); carro.castShadow = carro.receiveShadow = true; auto.add(carro);
  const vid = new Shape(); vid.moveTo(-0.78, 0.93); vid.lineTo(-0.4, 1.25); vid.quadraticCurveTo(0.3, 1.33, 0.88, 1.23); vid.lineTo(1.2, 0.94);
  [-0.725, 0.715].forEach((x) => { const v = new Mesh(new ExtrudeGeometry(vid, { depth: 0.012, bevelEnabled: false }), mat(C.marino)); v.rotation.y = Math.PI / 2; v.position.set(x, 0, 0); auto.add(v); });
  const paraf = bloque(1.12, 0.02, 0.6, C.marino, 0, 0, 0, auto); paraf.position.set(0, 1.19, 0.77); paraf.rotation.x = 0.7;
  [-0.5, 0.5].forEach((x) => bloque(0.26, 0.12, 0.05, C.crema, x, 0.58, 1.85, auto, 0.02)); bloque(1.2, 0.08, 0.04, C.marino, 0, 0.38, 1.85, auto);
  [[-0.68, 1.05], [0.68, 1.05], [-0.68, -1.1], [0.68, -1.1]].forEach(([x, z]) => { const w = pieza(new CylinderGeometry(0.31, 0.31, 0.2, 26), C.marino, x, 0.25, z, auto); w.rotation.z = Math.PI / 2; const q = pieza(new CylinderGeometry(0.15, 0.15, 0.22, 20), C.crema, x, 0.25, z, auto); q.rotation.z = Math.PI / 2; });
  const car = grupo(3.85, -0.08, 2.35);
  bloque(0.12, 0.7, 0.1, C.linea, 0, 0, 0, car); car.position.y = -0.08; bloque(0.4, 0.62, 0.18, C.marino, 0, 0.62, 0.03, car, 0.06); pieza(new CylinderGeometry(0.1, 0.1, 0.03, 24), C.dorado, 0, 1, 0.13, car).rotation.x = Math.PI / 2;
  const cable = pieza(new TorusGeometry(0.36, 0.026, 8, 30, Math.PI), C.marino, 4.3, 0.72, 2.32); cable.rotation.z = Math.PI;

  // Bomba y estanque, al costado izquierdo
  const bom = grupo(-6.15, -0.2, 1.7);
  bloque(1.2, 0.1, 2.3, C.gris, 0, 0, 0, bom); tubo(0.42, 1.25, C.marino, 0, 0.1, -0.55, bom); pieza(new SphereGeometry(0.42, 28, 12, 0, 7, 0, Math.PI / 2), C.marino, 0, 1.35, -0.55, bom);
  const mot = pieza(new CylinderGeometry(0.2, 0.2, 0.62, 26), C.dorado, 0, 0.42, 0.72, bom); mot.rotation.x = Math.PI / 2; const vol = pieza(new CylinderGeometry(0.28, 0.28, 0.18, 28), C.linea, 0, 0.42, 0.32, bom); vol.rotation.x = Math.PI / 2; bloque(0.36, 0.12, 0.6, C.linea, 0, 0.1, 0.7, bom); tubo(0.06, 0.75, C.linea, 0, 0.62, 0.32, bom);

  // Medidor y empalme, en la entrada
  const med = grupo(8.6, -0.2, 2.6);
  tubo(0.09, 4.3, C.linea, 0, 0, 0, med); bloque(1.3, 0.08, 0.08, C.linea, 0, 3.9, 0, med); [-0.55, 0, 0.55].forEach((x) => tubo(0.05, 0.14, C.dorado, x, 3.98, 0, med));
  bloque(0.5, 0.68, 0.24, C.marino, 0, 1.15, 0.16, med, 0.04); const vis = pieza(new CylinderGeometry(0.17, 0.17, 0.04, 28), C.crema, 0, 1.6, 0.29, med); vis.rotation.x = Math.PI / 2;
  // Dos arbustos para la escala
  [[-6, 3.9, 0.42], [2.7, 4.1, 0.36], [3.4, 4.25, 0.26]].forEach(([x, z, s]) => { const b = pieza(new SphereGeometry(s, 16, 12), 0x8a9a78, x, s * 0.6 - 0.2, z); b.scale.y = 0.85; });

  e.add(new HemisphereLight(0xffffff, 0xc9bda4, 1.55));
  const sol = new DirectionalLight(0xfff6e4, 1.75); sol.position.set(6, 12, 9); sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, near: 1, far: 34 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; e.add(sol);

  // Puntos: dónde va la marca y a qué distancia mira la cámara
  const P = {
    tablero: [new Vector3(0.62, 1.62, -2.3), 9.5], enchufe: [new Vector3(-0.35, 0.75, -0.75), 9.5], luces: [new Vector3(-3.2, 1.95, 0.75), 11],
    bomba: [new Vector3(-6.15, 0.75, 2.35), 10], cargador: [new Vector3(3.85, 1.0, 2.5), 11], paneles: [new Vector3(5.2, 2.75, 0.6), 13], empalme: [new Vector3(8.6, 1.5, 2.9), 11],
  };
  const centro = new Vector3(1.15, -0.35, 0.2);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const est = { giro: 0.26, dist: 1, mira: centro.clone() }, fin = { giro: 0.26, dist: 1, mira: centro.clone() };
  let lejos = 30, pedida = 0, elegido = null, ancho = 0, alto = 0;
  const marcas = [...caja.querySelectorAll('[data-c3-marca]')];
  const v = new Vector3();
  const pintar = () => {
    pedida = 0;
    const k = quieto ? 1 : 0.14;
    est.giro += (fin.giro - est.giro) * k; est.dist += (fin.dist - est.dist) * k; est.mira.lerp(fin.mira, k);
    const d = lejos * est.dist, alt = 0.52;
    cam.position.set(est.mira.x + Math.sin(est.giro) * Math.cos(alt) * d, est.mira.y + Math.sin(alt) * d, est.mira.z + Math.cos(est.giro) * Math.cos(alt) * d);
    cam.lookAt(est.mira); r.render(e, cam);
    for (const m of marcas) { v.copy(P[m.dataset.c3Marca][0]).project(cam); m.style.transform = `translate(${((v.x + 1) / 2) * ancho}px, ${((1 - v.y) / 2) * alto}px)`; }
    if (Math.abs(fin.giro - est.giro) > 0.001 || Math.abs(fin.dist - est.dist) > 0.001 || est.mira.distanceTo(fin.mira) > 0.004) pedir();
  };
  const pedir = () => { if (!pedida) pedida = requestAnimationFrame(pintar); };
  const medir = () => {
    const b = caja.getBoundingClientRect(); ancho = b.width; alto = b.height;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.updateProjectionMatrix();
    lejos = Math.max(24, 39.5 / cam.aspect); pedir();
  };
  new ResizeObserver(medir).observe(caja); medir();

  // Giro con el dedo o el mouse: solo en horizontal, el scroll sigue libre
  let x0 = null, movio = false;
  lienzo.addEventListener('pointerdown', (ev) => { x0 = ev.clientX; movio = false; });
  addEventListener('pointermove', (ev) => { if (x0 === null) return; const dx = ev.clientX - x0; if (Math.abs(dx) > 3) movio = true; x0 = ev.clientX; api.girar(-dx * 0.006); });
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { x0 = null; }));
  marcas.forEach((m) => m.addEventListener('click', () => alElegir(m.dataset.c3Marca)));

  const api = {
    girar(a) { fin.giro = Math.min(1.05, Math.max(-0.55, fin.giro + a)); pedir(); },
    elegir(id) {
      elegido = id; const p = P[id];
      if (p) { fin.mira.copy(p[0]).lerp(centro, 0.25); fin.dist = Math.min(0.66, p[1] / 17); } else { fin.mira.copy(centro); fin.dist = 1; }
      marcas.forEach((m) => m.classList.toggle('activa', m.dataset.c3Marca === id)); pedir();
    },
    energia(si) {
      luces.forEach((l) => { l.intensity = si ? 3.2 : 0; }); luzMat.color.set(si ? 0xffe9b0 : 0x9aa3af);
      barras.forEach((b) => { b.material = si ? calor : frio; }); palancas[0].position.y = si ? 0.72 : 0.6; pedir();
    },
    get elegido() { return elegido; },
  };
  return api;
}
