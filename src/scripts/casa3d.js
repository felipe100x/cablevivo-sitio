// Casa eléctrica en 3D (29 dic 2026, segunda versión: color, vida, giro
// completo y zoom). Modelo propio; three.js (MIT) se descarga solo cuando
// la sección se acerca a la pantalla. Las piezas quietas se funden en
// pocas mallas y las sombras se calculan una vez: así gira fluido
// también en computadores sin tarjeta de video.
// 31 dic 2026: la casa responde. `estado(punto, s)` muestra lo que la persona
// probó en el panel (qué enchufó, qué síntoma tiene) y tocar un objeto lo elige.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, InstancedMesh, Object3D,
  BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, TorusGeometry, ConeGeometry, PlaneGeometry, ExtrudeGeometry, TubeGeometry, Shape,
  DirectionalLight, HemisphereLight, PointLight, Vector2, Vector3, Raycaster, Color, CatmullRomCurve3, CanvasTexture, RepeatWrapping, PCFShadowMap, SRGBColorSpace, NeutralToneMapping,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = {
  marino: 0x0b1f3a, crema: 0xfff6e4, dorado: 0xf2b21b, pasto: 0x86c25a, pasto2: 0x6fae49, tierra: 0x9c6a42, muro: 0xfff8ea, muroVerde: 0x8fc7bd, muroDurazno: 0xffd3a8,
  madera: 0xb9733f, maderaClara: 0xe0a868, rojo: 0xe2452f, azul: 0x2f74c0, celeste: 0x8fd0ee, turquesa: 0x2f9d92, hoja: 0x4f9a43, hoja2: 0x6cba4c, hoja3: 0x3c8240,
  blanco: 0xffffff, gris: 0xb9c2cb, grisOsc: 0x5d6976, cemento: 0xcfd3d6, terracota: 0xcf6b3c, rosa: 0xf08a9d, panel: 0x1d4fa3, vidrio: 0xbfe6f7, negro: 0x1c232d,
};
const azar = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(77);
const textura = (n, dibuja, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = c.height = n; dibuja(c.getContext('2d'), n);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
};

export function montar(caja, alElegir) {
  const lienzo = caja.querySelector('canvas');
  const r = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = SRGBColorSpace; r.toneMapping = NeutralToneMapping; r.toneMappingExposure = 1.06;
  r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
  const e = new Scene();
  const cam = new PerspectiveCamera(28, 1, 0.5, 120);
  const mats = {};
  const mat = (c) => (mats[c] ??= new MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0 }));
  const conTextura = (t) => new MeshStandardMaterial({ map: t, roughness: 0.85 });
  const pieza = (geo, c, x, y, z, p) => { const m = new Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  // x, y, z = centro de la base
  const bloque = (w, h, d, c, x, y, z, p, radio = 0) => pieza(radio ? new RoundedBoxGeometry(w, h, d, 2, radio) : new BoxGeometry(w, h, d), c, x, y + h / 2, z, p);
  const tubo = (ra, h, c, x, y, z, p, rb = ra, n = 22) => pieza(new CylinderGeometry(rb, ra, h, n), c, x, y + h / 2, z, p);
  const bola = (s, c, x, y, z, p, d = 1) => pieza(new IcosahedronGeometry(s, d + 1), c, x, y, z, p);
  const grupo = (x = 0, y = 0, z = 0, giro = 0, p = e) => { const g = new Group(); g.position.set(x, y, z); g.rotation.y = giro; p.add(g); return g; };
  // Junta todas las piezas de un grupo en una malla por material
  const fundir = (g) => {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); const por = new Map(); const fuera = [];
    g.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); Object.keys(q.attributes).forEach((a) => { if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); }); q.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (!por.has(m.material)) por.set(m.material, []); por.get(m.material).push(q); fuera.push(m); });
    fuera.forEach((m) => m.removeFromParent()); g.clear();
    por.forEach((gs, k) => { const m = new Mesh(mergeGeometries(gs), k); m.castShadow = m.receiveShadow = true; g.add(m); }); return g;
  };

  // ——— Terreno ———
  const base = grupo();
  const tPasto = textura(128, (x, n) => { x.fillStyle = '#86c25a'; x.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { x.fillStyle = ['#79b64f', '#93cd66', '#6fae49', '#a0d672'][i % 4]; x.fillRect(azar() * n, azar() * n, 2, 4 + azar() * 4); } }, 7, 4);
  const tMadera = textura(256, (x, n) => { const h = n / 6; for (let i = 0; i < 6; i++) { x.fillStyle = ['#dca066', '#d29459', '#e2aa72', '#d79a5e', '#dea56b', '#cf9055'][i]; x.fillRect(0, i * h, n, h); x.fillStyle = 'rgba(110,60,20,.35)'; x.fillRect(0, i * h, n, 2); x.fillRect((i * 97) % n, i * h, 2, h); for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(120,70,30,.10)'; x.fillRect(azar() * n, i * h + azar() * h, 60, 1.500); } } }, 2, 2);
  const tCeramica = textura(128, (x, n) => { x.fillStyle = '#f4efe4'; x.fillRect(0, 0, n, n); x.fillStyle = '#9fd3cd'; x.fillRect(0, 0, n / 2, n / 2); x.fillRect(n / 2, n / 2, n / 2, n / 2); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.strokeRect(0, 0, n / 2, n / 2); x.strokeRect(n / 2, n / 2, n / 2, n / 2); }, 5, 5);
  bloque(19, 0.5, 11, C.tierra, 1.2, -0.82, 0.3, base, 0.2);
  bloque(19.02, 0.16, 11.02, conTextura(tPasto), 1.2, -0.36, 0.3, base, 0.06);
  bloque(8.5, 0.2, 5.5, C.cemento, -1, -0.22, 0, base);
  bloque(4.3, 0.03, 5.1, conTextura(tCeramica), -2.85, -0.02, 0, base); bloque(3.8, 0.03, 5.1, conTextura(tMadera), 1.2, -0.02, 0, base);
  bloque(4.2, 0.1, 6.2, C.cemento, 5.4, -0.22, 0.4, base); for (let i = 0; i < 3; i++) bloque(4.2, 0.012, 0.04, C.gris, 5.4, -0.12, -1.2 + i * 1.6, base);
  [[0.9, 3.25], [1.15, 3.95], [0.8, 4.65], [1.1, 5.3]].forEach(([x, z]) => tubo(0.36, 0.06, C.cemento, x, -0.21, z, base, 0.34, 9));

  // ——— Interior ———
  const casa = grupo();
  // Cocina
  bloque(2.6, 0.86, 0.66, C.turquesa, -3.2, 0, -2.13, casa, 0.03); bloque(2.7, 0.07, 0.74, C.crema, -3.2, 0.86, -2.11, casa, 0.02);
  [-4.06, -3.2, -2.34].forEach((x) => { bloque(0.74, 0.62, 0.02, 0x37ab9f, x, 0.12, -1.79, casa); bloque(0.2, 0.03, 0.04, C.dorado, x, 0.62, -1.77, casa); });
  bloque(0.55, 0.02, 0.4, C.gris, -2.7, 0.93, -2.1, casa); bloque(2.5, 0.6, 0.34, C.crema, -3.2, 1.72, -2.36, casa, 0.03); [-3.8, -2.6].forEach((x) => bloque(0.16, 0.03, 0.04, C.dorado, x, 1.8, -2.18, casa));
  bloque(0.8, 1.9, 0.72, 0xf0f4f7, -1.3, 0, -2.1, casa, 0.07); bloque(0.04, 0.55, 0.05, C.grisOsc, -1.6, 1.2, -1.72, casa); bloque(0.04, 0.4, 0.05, C.grisOsc, -1.6, 0.5, -1.72, casa); bloque(0.76, 0.02, 0.02, C.gris, -1.3, 1.08, -1.73, casa);
  [[C.rojo, -1.15, 1.5], [C.dorado, -1.02, 1.38], [C.azul, -1.2, 1.33]].forEach(([c, x, y]) => bloque(0.1, 0.1, 0.02, c, x, y, -1.73, casa));
  tubo(0.14, 0.26, C.rojo, -3.75, 0.93, -2.1, casa, 0.1); pieza(new TorusGeometry(0.1, 0.02, 8, 16), C.negro, -3.6, 1.07, -2.1, casa); tubo(0.03, 0.04, C.negro, -3.75, 1.19, -2.1, casa);
  tubo(0.17, 0.08, C.crema, -4.25, 0.93, -2.05, casa, 0.22); [[-4.3, C.rojo], [-4.18, C.dorado], [-4.24, C.hoja2]].forEach(([x, c], i) => bola(0.08, c, x, 1.05, -2.08 + i * 0.06, casa));
  // Comedor
  bloque(1.8, 0.08, 1.05, C.madera, -3.2, 0.72, 0.8, casa, 0.03); [[-0.78, -0.42], [0.78, -0.42], [-0.78, 0.42], [0.78, 0.42]].forEach(([a, b]) => tubo(0.045, 0.72, C.madera, -3.2 + a, 0, 0.8 + b, casa));
  tubo(0.09, 0.2, C.azul, -3.2, 0.8, 0.8, casa, 0.12); [[-0.06, C.rosa], [0.07, C.dorado], [0, C.rojo]].forEach(([a, c], i) => { tubo(0.012, 0.22, C.hoja, -3.2 + a, 0.98, 0.8 + i * 0.03, casa); bola(0.065, c, -3.2 + a, 1.23, 0.8 + i * 0.03, casa); });
  [[-0.48, 1, C.rojo], [0.48, 1, C.azul], [-0.48, -1, C.azul], [0.48, -1, C.rojo]].forEach(([a, l, c]) => { const x = -3.2 + a, z = 0.8 + l * 0.84; bloque(0.46, 0.06, 0.44, c, x, 0.42, z, casa, 0.02); bloque(0.46, 0.5, 0.05, c, x, 0.48, z + l * 0.22, casa, 0.02); [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(([p, q]) => tubo(0.022, 0.42, C.madera, x + p, 0, z + q, casa)); });
  // Living
  const tAlf = textura(128, (x, n) => { ['#e2452f', '#fff1d6', '#2f74c0', '#fff1d6', '#f2b21b', '#fff1d6'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, (i * n) / 6, n, n / 6); }); });
  bloque(2.5, 0.03, 1.7, conTextura(tAlf), 1.6, 0.012, 0.35, casa);
  bloque(2.2, 0.36, 0.9, C.azul, 1.6, 0.1, 1.6, casa, 0.1); bloque(2.2, 0.52, 0.26, C.azul, 1.6, 0.36, 1.98, casa, 0.1); [0.55, 2.65].forEach((x) => bloque(0.24, 0.36, 0.9, 0x2766ab, x, 0.36, 1.6, casa, 0.09));
  bloque(0.44, 0.4, 0.14, C.dorado, 1.02, 0.46, 1.74, casa, 0.06).rotation.x = -0.25; bloque(0.44, 0.4, 0.14, C.rojo, 2.18, 0.46, 1.74, casa, 0.06).rotation.x = -0.25;
  bloque(0.95, 0.06, 0.55, C.maderaClara, 1.6, 0.36, 0.4, casa, 0.02); [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(([a, b]) => tubo(0.025, 0.36, C.madera, 1.6 + a, 0, 0.4 + b, casa)); bloque(0.26, 0.04, 0.18, C.turquesa, 1.45, 0.42, 0.4, casa); bloque(0.24, 0.03, 0.17, C.rosa, 1.46, 0.46, 0.41, casa);
  bloque(1.6, 0.42, 0.44, C.madera, 2.2, 0.02, -2.2, casa, 0.03); bloque(1.36, 0.8, 0.07, C.negro, 2.2, 0.5, -2.24, casa, 0.02);
  const maceta = (x, z, s, p, y = 0) => { tubo(0.16 * s, 0.3 * s, C.terracota, x, y, z, p, 0.22 * s); for (let i = 0; i < 7; i++) { const a = i * 0.9; const h = pieza(new ConeGeometry(0.09 * s, 0.75 * s, 5), [C.hoja, C.hoja2, C.hoja3][i % 3], x + Math.cos(a) * 0.13 * s, y + 0.6 * s, z + Math.sin(a) * 0.13 * s, p); h.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); } };
  maceta(2.75, -0.9, 1.25, casa); maceta(-4.6, -1.0, 1, casa);
  bloque(0.14, 2.6, 2.3, C.muroDurazno, -0.6, 0, -1.4, casa); bloque(0.18, 0.07, 2.34, C.blanco, -0.6, 2.6, -1.4, casa);
  // Estufa (enchufe)
  const estufa = grupo(0.02, 0, -1.6, Math.PI / 2, casa); bloque(0.86, 0.66, 0.24, C.crema, 0, 0.06, 0, estufa, 0.05); bloque(0.72, 0.48, 0.02, C.negro, 0, 0.14, 0.12, estufa);
  const enc = grupo(-0.5, 0.42, -0.72, Math.PI / 2, casa); [-0.09, 0, 0.09].forEach((x) => pieza(new SphereGeometry(0.026, 8, 6), C.negro, x, 0.13, 0.055, enc));
  // Banquillo con lo que se enchufa en la misma regleta
  bloque(0.5, 0.06, 1.95, C.maderaClara, -0.3, 0.3, 0.78, casa, 0.02); [[-0.5, -0.1], [-0.1, -0.1], [-0.5, 1.66], [-0.1, 1.66]].forEach(([x, z]) => bloque(0.06, 0.3, 0.06, C.madera, x, 0, z, casa));
  tubo(0.17, 0.3, C.azul, -0.3, 0.39, 0.1, casa, 0.12); tubo(0.035, 0.05, C.negro, -0.3, 0.69, 0.1, casa); pieza(new TorusGeometry(0.11, 0.022, 8, 16), C.negro, -0.3, 0.55, 0.28, casa).rotation.y = Math.PI / 2;
  bloque(0.2, 0.09, 0.4, C.turquesa, -0.3, 0.4, 0.66, casa, 0.04); pieza(new TorusGeometry(0.11, 0.024, 8, 16, Math.PI), C.crema, -0.3, 0.48, 0.66, casa).rotation.y = Math.PI / 2;
  bloque(0.42, 0.42, 0.66, C.gris, -0.3, 0.36, 1.32, casa, 0.03); bloque(0.02, 0.32, 0.1, C.negro, -0.085, 0.41, 1.57, casa); [0.5, 0.6, 0.7].forEach((y) => pieza(new SphereGeometry(0.022, 8, 6), C.crema, -0.07, y, 1.57, casa));
  fundir(casa);
  const frio = new Color(C.blanco), tibio = new Color(0xff9a2e), quemado = new Color(0xd92a14);
  const placaMat = new MeshStandardMaterial({ color: C.blanco, roughness: 0.6 });
  bloque(0.38, 0.28, 0.05, placaMat, 0, -0.01, 0.015, grupo(-0.5, 0.42, -0.72, Math.PI / 2), 0.02);
  bloque(0.16, 0.07, 0.8, placaMat, -0.36, -0.01, -0.62, e, 0.02);

  // ——— Muros: el que queda entre tú y la casa se baja solo ———
  const muros = [];
  const muro = (nx, nz, arma) => { const g = grupo(0, 0, 0); arma(g); fundir(g); muros.push({ g, nx, nz, k: 1 }); };
  const ventana = (g, x, z, eje) => { const w = eje === 'x'; bloque(w ? 1.5 : 0.24, 0.08, w ? 0.24 : 1.5, C.blanco, x, 0.95, z, g); bloque(w ? 1.5 : 0.24, 0.08, w ? 0.24 : 1.5, C.blanco, x, 2.05, z, g); [-0.71, 0, 0.71].forEach((d) => bloque(w ? 0.08 : 0.22, 1.06, w ? 0.22 : 0.08, C.blanco, x + (w ? d : 0), 1.02, z + (w ? 0 : d), g)); bloque(w ? 1.4 : 0.04, 1.04, w ? 0.04 : 1.4, C.vidrio, x, 1.02, z, g); };
  const tapa = (g, w, d, x, z) => bloque(w, 0.08, d, C.marino, x, 2.6, z, g);
  muro(0, -1, (g) => { bloque(4.5, 2.6, 0.18, C.muroVerde, -2.85, 0, -2.6, g); bloque(3.9, 2.6, 0.18, C.muro, 1.35, 0, -2.6, g); bloque(8.4, 2.6, 0.04, C.muro, -0.9, 0, -2.71, g); tapa(g, 8.46, 0.26, -0.9, -2.63); bloque(0.62, 0.5, 0.04, C.madera, 2.9, 1.65, -2.49, g); bloque(0.5, 0.38, 0.05, C.celeste, 2.9, 1.71, -2.485, g); bloque(0.5, 0.14, 0.055, C.hoja2, 2.9, 1.71, -2.483, g); });
  muro(-1, 0, (g) => { const v = 0.85; bloque(0.18, 2.6, 2.6, C.muroVerde, -5.1, 0, -1.3 - 0.0, g); bloque(0.18, 0.95, 1.5, C.muroVerde, -5.1, 0, v, g); bloque(0.18, 0.5, 1.5, C.muroVerde, -5.1, 2.1, v, g); bloque(0.18, 2.6, 1.05, C.muroVerde, -5.1, 0, 2.12, g); bloque(0.18, 2.6, 0.12, C.muroVerde, -5.1, 0, 0.05, g); ventana(g, -5.1, v, 'z'); tapa(g, 0.26, 5.44, -5.13, 0); });
  muro(0, 1, (g) => { const V = -3.1, P = 1; bloque(1.25, 2.6, 0.18, C.muro, -4.5, 0, 2.6, g); bloque(1.5, 0.95, 0.18, C.muro, V, 0, 2.6, g); bloque(1.5, 0.5, 0.18, C.muro, V, 2.1, 2.6, g); bloque(2.85, 2.6, 0.18, C.muro, -0.93, 0, 2.6, g); bloque(1.0, 0.5, 0.18, C.muro, P, 2.1, 2.6, g); bloque(1.75, 2.6, 0.18, C.muro, 2.37, 0, 2.6, g); ventana(g, V, 2.6, 'x'); bloque(0.96, 2.1, 0.12, C.rojo, P, 0, 2.6, g); bola(0.05, C.dorado, P + 0.35, 1, 2.69, g); tapa(g, 8.46, 0.26, -0.9, 2.63); });
  muro(1, 0, (g) => { bloque(0.18, 2.6, 5.2, C.muro, 3.25, 0, 0, g); tapa(g, 0.26, 5.44, 3.28, 0); });

  // ——— Tablero, siempre a la vista ———
  const tab = grupo(0.55, 1.02, -2.46);
  bloque(0.86, 1.08, 0.12, C.grisOsc, 0, 0, 0, tab, 0.04); bloque(0.72, 0.92, 0.03, C.blanco, 0, 0.08, 0.06, tab);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) bloque(0.14, 0.3, 0.05, f || i ? C.marino : C.rojo, -0.24 + i * 0.16, 0.58 - f * 0.4, 0.08, tab);
  fundir(tab); const palanca = bloque(0.1, 0.13, 0.12, C.dorado, -0.24, 0.72, 0.12, tab);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) if (f || i) bloque(0.07, 0.1, 0.06, C.blanco, -0.24 + i * 0.16, 0.73 - f * 0.4, 0.11, tab);

  // ——— Estacionamiento, paneles, auto y cargador ———
  const est = grupo();
  [[3.55, -2.2], [7.3, -2.2], [3.55, 2.7], [7.3, 2.7]].forEach(([x, z]) => bloque(0.14, z < 0 ? 2.75 : 2.15, 0.14, C.madera, x, -0.12, z, est));
  const techo = grupo(5.42, 2.42, 0.25, 0, est); techo.rotation.x = 0.13; bloque(4.3, 0.1, 5.5, C.maderaClara, 0, 0, 0, techo);
  // Cada panel es una pieza aparte: se muestran los que la casa necesita
  const paneles = [], techoPaneles = grupo(5.42, 2.42, 0.25); techoPaneles.rotation.x = 0.13;
  for (let j = 1; j >= 0; j--) for (let i = 0; i < 3; i++) {
    const g = grupo(-1.34 + i * 1.34, 0, -1.2 + j * 2.4, 0, techoPaneles); bloque(1.24, 0.05, 2.2, C.blanco, 0, 0.11, 0, g); bloque(1.16, 0.02, 2.12, C.panel, 0, 0.155, 0, g);
    for (let k = 1; k < 5; k++) bloque(1.16, 0.004, 0.02, 0x7fb0ea, 0, 0.175, -1.06 + k * 0.424, g); [-0.29, 0, 0.29].forEach((d) => bloque(0.016, 0.004, 2.12, 0x7fb0ea, d, 0.175, 0, g));
    paneles.push(fundir(g));
  }
  const auto = grupo(5.55, -0.12, 0.6, 0, est);
  const perfil = new Shape(); perfil.moveTo(-1.75, 0.3); perfil.lineTo(-1.78, 0.72); perfil.quadraticCurveTo(-1.5, 0.86, -0.95, 0.9); perfil.lineTo(-0.45, 1.32); perfil.quadraticCurveTo(0.3, 1.42, 0.95, 1.3); perfil.lineTo(1.5, 0.92); perfil.quadraticCurveTo(1.78, 0.88, 1.76, 0.5); perfil.lineTo(1.74, 0.3);
  const pintura = new MeshStandardMaterial({ color: C.rojo, roughness: 0.32, metalness: 0.1 });
  const carro = pieza(new ExtrudeGeometry(perfil, { depth: 1.24, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3, curveSegments: 10 }), pintura, -0.62, 0, 0, auto); carro.rotation.y = Math.PI / 2;
  const vid = new Shape(); vid.moveTo(-0.78, 0.93); vid.lineTo(-0.4, 1.25); vid.quadraticCurveTo(0.3, 1.33, 0.88, 1.23); vid.lineTo(1.2, 0.94);
  [-0.725, 0.715].forEach((x) => { pieza(new ExtrudeGeometry(vid, { depth: 0.012, bevelEnabled: false }), C.marino, x, 0, 0, auto).rotation.y = Math.PI / 2; });
  const par = bloque(1.12, 0.02, 0.6, C.marino, 0, 0, 0, auto); par.position.set(0, 1.19, 0.77); par.rotation.x = 0.7; const lun = bloque(1.12, 0.02, 0.6, C.marino, 0, 0, 0, auto); lun.position.set(0, 1.19, -1.32); lun.rotation.x = -0.62;
  [-0.5, 0.5].forEach((x) => { bloque(0.28, 0.13, 0.05, 0xfff3c4, x, 0.58, 1.85, auto, 0.02); bloque(0.28, 0.12, 0.05, 0x9c1c10, x, 0.6, -1.85, auto, 0.02); }); bloque(1.2, 0.08, 0.04, C.negro, 0, 0.38, 1.85, auto);
  [[-0.68, 1.05], [0.68, 1.05], [-0.68, -1.1], [0.68, -1.1]].forEach(([x, z]) => { pieza(new CylinderGeometry(0.31, 0.31, 0.2, 22), C.negro, x, 0.27, z, auto).rotation.z = Math.PI / 2; pieza(new CylinderGeometry(0.15, 0.15, 0.22, 16), C.gris, x, 0.27, z, auto).rotation.z = Math.PI / 2; });
  const cg = grupo(3.95, -0.12, 2.35, 0, est); bloque(0.12, 0.7, 0.1, C.grisOsc, 0, 0, 0, cg); bloque(0.42, 0.66, 0.2, C.blanco, 0, 0.64, 0.02, cg, 0.06); bloque(0.3, 0.2, 0.02, C.marino, 0, 0.98, 0.125, cg);
  pieza(new TubeGeometry(new CatmullRomCurve3([new Vector3(4.15, 0.75, 2.4), new Vector3(4.4, 0.2, 2.65), new Vector3(4.75, 0.25, 2.6), new Vector3(4.95, 0.62, 2.3)]), 24, 0.032, 6), C.turquesa, 0, 0, 0, est);
  fundir(est);

  // ——— Patio: árboles, flores, bomba, poste, cerco ———
  const patio = grupo();
  const arbol = (x, z, s) => { tubo(0.13 * s, 1.1 * s, C.madera, x, -0.25, z, patio, 0.09 * s, 9); [[0, 1.5, 0, 0.72], [0.42, 1.25, 0.18, 0.5], [-0.4, 1.3, -0.15, 0.52], [0.08, 2.02, 0.05, 0.5]].forEach(([a, b, c, q], i) => bola(q * s, [C.hoja2, C.hoja, C.hoja3, C.hoja2][i], x + a * s, b * s - 0.2, z + c * s, patio)); };
  arbol(-7.2, -3.6, 1.35); arbol(-3.4, -4.1, 0.95); arbol(9.4, -3.7, 1.25); arbol(3.6, -4.2, 0.8);
  [[-7.3, 4.8, 0.42], [-5.6, 3.6, 0.34], [2.9, 3.4, 0.36], [2.35, 3.55, 0.26], [9.7, 0.6, 0.4]].forEach(([x, z, s], i) => bola(s, i % 2 ? C.hoja2 : C.hoja, x, s * 0.45 - 0.2, z, patio));
  for (let i = 0; i < 46; i++) { const z = 3.1 + azar() * 2.3, x = -7.6 + azar() * 7.4; tubo(0.012, 0.16, C.hoja3, x, -0.2, z, patio, 0.012, 4); bola(0.06, [C.rosa, C.dorado, C.blanco, C.rojo, 0xa06cd5][i % 5], x, -0.02, z, patio, 0); }
  for (let i = 0; i < 16; i++) { bloque(0.13, 0.62, 0.05, C.blanco, -7.9 + i * 1.21, -0.22, -5, patio, 0.02); } bloque(18.3, 0.07, 0.04, C.blanco, 1.2, 0.12, -5, patio);
  bloque(1.5, 0.1, 2.7, C.cemento, -6.5, -0.22, 0.4, patio); tubo(0.48, 1.35, C.azul, -6.5, -0.12, -0.2, patio, 0.48, 28); pieza(new SphereGeometry(0.48, 24, 10, 0, 7, 0, Math.PI / 2), 0x3f8ad6, -6.5, 1.23, -0.2, patio); [0.25, 0.75].forEach((y) => pieza(new TorusGeometry(0.485, 0.025, 6, 28), 0x2766ab, -6.5, y, -0.2, patio).rotation.x = Math.PI / 2);
  pieza(new CylinderGeometry(0.22, 0.22, 0.66, 20), C.turquesa, -6.5, 0.2, 1.25, patio).rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) pieza(new TorusGeometry(0.225, 0.016, 5, 20), 0x237a71, -6.5, 0.2, 1.02 + i * 0.12, patio); bloque(0.4, 0.12, 0.62, C.grisOsc, -6.5, -0.12, 1.2, patio);
  pieza(new CylinderGeometry(0.3, 0.3, 0.2, 24), C.dorado, -6.5, 0.2, 0.82, patio).rotation.x = Math.PI / 2; tubo(0.06, 0.6, C.grisOsc, -6.5, 0.42, 0.82, patio); pieza(new TubeGeometry(new CatmullRomCurve3([new Vector3(-6.5, 1, 0.82), new Vector3(-6.3, 1.12, 0.8), new Vector3(-5.7, 1.12, 0.6), new Vector3(-5.2, 1.12, 0.4)]), 12, 0.05, 6), C.grisOsc, 0, 0, 0, patio);
  tubo(0.11, 4.9, 0xa8794f, 9, -0.25, 2.9, patio, 0.08, 10); bloque(1.5, 0.1, 0.1, 0x8a6240, 9, 4.15, 2.9, patio); [-0.6, 0, 0.6].forEach((x) => tubo(0.055, 0.15, C.blanco, 9 + x, 4.25, 2.9, patio, 0.035, 10));
  bloque(0.56, 0.76, 0.26, C.gris, 9, 1.05, 3.08, patio, 0.04); bloque(0.36, 0.3, 0.03, C.negro, 9, 1.4, 3.22, patio, 0.02);
  [-0.6, 0, 0.6].forEach((d) => pieza(new TubeGeometry(new CatmullRomCurve3([new Vector3(9 + d, 4.38, 2.9), new Vector3(9.6 + d * 0.8, 4.1, 0.5), new Vector3(10 + d * 0.6, 4.3, -4.9)]), 16, 0.014, 4), C.negro, 0, 0, 0, patio));
  // Perro
  const pr = grupo(2.1, -0.2, 4.35, -0.7, patio); bloque(0.62, 0.3, 0.26, C.maderaClara, 0, 0.26, 0, pr, 0.08); bloque(0.28, 0.28, 0.26, C.maderaClara, 0.4, 0.48, 0, pr, 0.07); bloque(0.14, 0.12, 0.16, C.crema, 0.57, 0.5, 0, pr, 0.04); bola(0.03, C.negro, 0.65, 0.6, 0, pr, 0); [-0.1, 0.1].forEach((z) => { bloque(0.07, 0.16, 0.08, C.madera, 0.33, 0.68, z, pr, 0.02); bola(0.02, C.negro, 0.54, 0.68, z * 0.8, pr, 0); }); [[-0.22, -0.08], [-0.22, 0.08], [0.22, -0.08], [0.22, 0.08]].forEach(([x, z]) => bloque(0.08, 0.28, 0.08, C.maderaClara, x, 0, z, pr, 0.02)); bloque(0.05, 0.05, 0.28, C.rojo, 0.29, 0.5, 0, pr);
  fundir(base); fundir(patio);
  const cola = grupo(2.1, -0.2, 4.35, -0.7); const colita = bloque(0.28, 0.06, 0.06, C.maderaClara, -0.14, 0, 0, grupo(-0.3, 0.48, 0, 0, cola), 0.02); const giroCola = colita.parent; giroCola.rotation.z = -0.6;

  // ——— Lo que se enciende ———
  const teleMat = new MeshBasicMaterial({ color: 0x58b4ea }), ledMat = new MeshBasicMaterial({ color: 0x37d67a }), calor = new MeshBasicMaterial({ color: 0xff7a1f });
  const luces = [], luzMats = [], focos = [], pantallas = [];
  const lampara = (x, z, c) => {
    const luzMat = new MeshBasicMaterial({ color: 0xfff0b8 }); luzMats.push(luzMat);
    pantallas.push(tubo(0.014, 0.7, C.negro, x, 2.05, z, e, 0.014, 6), pieza(new ConeGeometry(0.36, 0.28, 28, 1, true), new MeshStandardMaterial({ color: c, side: 2, roughness: 0.6 }), x, 1.96, z, e));
    const foco = pieza(new SphereGeometry(0.12, 16, 12), luzMat, x, 1.86, z, e); foco.castShadow = false; focos.push(foco); pantallas.push(foco); const l = new PointLight(0xffcf7a, 3, 6.5, 1.5); l.position.set(x, 1.65, z); e.add(l); luces.push(l);
  };
  lampara(-3.2, 0.8, C.rojo); lampara(1.6, 0.4, C.dorado);
  const brilla = (w, h, m, x, y, z, ry = 0) => { const q = new Mesh(new PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; e.add(q); return q; };
  brilla(1.24, 0.68, teleMat, 2.2, 0.9, -2.2); brilla(0.24, 0.05, ledMat, 3.95, 0.95, 2.49);
  [0.24, 0.38, 0.52].forEach((y) => { const b = new Mesh(new CylinderGeometry(0.026, 0.026, 0.62, 10), calor); b.position.set(0.165, y, -1.6); b.rotation.x = Math.PI / 2; e.add(b); });
  const rotor = grupo(-6.5, 0.2, 0.7); [0, 1, 2].forEach((i) => { const a = bloque(0.44, 0.06, 0.03, C.crema, 0, -0.03, 0, rotor); a.rotation.z = (i * Math.PI) / 3; }); rotor.children.forEach((c) => { c.castShadow = false; });
  const vapor = [0, 1, 2].map((i) => { const m = new Mesh(new SphereGeometry(0.06, 10, 8), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); m.userData.d = i / 3; e.add(m); return m; });

  // ——— Lo que responde a la prueba ———
  const extra = grupo(); const brillo = (color, opacity = 1) => new MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
  const suave = (g, m, x, y, z, p = extra) => { const q = new Mesh(g, m); q.position.set(x, y, z); p.add(q); return q; };
  const cableMat = new MeshStandardMaterial({ color: 0xf2902b, roughness: 0.6 });
  const cable = (p) => { const q = new Mesh(new TubeGeometry(new CatmullRomCurve3(p.map((a) => new Vector3(...a))), 24, 0.022, 6), cableMat); extra.add(q); return q; };
  cable([[-0.46, 0.5, -0.72], [-0.32, 0.45, -0.72], [-0.3, 0.16, -0.7], [-0.36, 0.07, -0.66]]);
  // aparato -> cable desde la regleta y lo que brilla cuando está prendido
  const aparatos = {
    hervidor: [cable([[-0.34, 0.07, -0.5], [-0.2, 0.2, -0.36], [-0.12, 0.3, -0.12], [-0.2, 0.41, 0.02]]), suave(new CylinderGeometry(0.175, 0.175, 0.035, 22), brillo(0x36b8ff), -0.3, 0.405, 0.1)],
    plancha: [cable([[-0.34, 0.07, -0.4], [0.02, 0.06, -0.2], [0.04, 0.2, 0.3], [-0.16, 0.45, 0.56]]), suave(new BoxGeometry(0.22, 0.03, 0.42), brillo(0xff7a1f), -0.3, 0.395, 0.66)],
    horno: [cable([[-0.34, 0.07, -0.3], [0.12, 0.04, 0], [0.14, 0.06, 0.8], [-0.08, 0.42, 1.14]]), suave(new BoxGeometry(0.02, 0.28, 0.42), brillo(0xff9a2e), -0.083, 0.58, 1.26)],
    estufa: [cable([[-0.34, 0.07, -0.9], [-0.1, 0.05, -0.98], [0.02, 0.06, -1.05], [0.04, 0.16, -1.2]])],
  };
  const humo = Array.from({ length: 7 }, (_, i) => { const m = suave(new SphereGeometry(0.075, 10, 8), brillo(0x4c5561, 0.6), 0, 0, 0); m.userData.d = i / 7; return m; });
  const chispa = suave(new IcosahedronGeometry(0.17, 0), brillo(0xffe066), 0.31, 1.78, -2.28);
  const fiebre = suave(new CylinderGeometry(0.236, 0.236, 0.68, 20), brillo(0xe2331a, 0.5), -6.5, 0.2, 1.25); fiebre.rotation.x = Math.PI / 2;
  const tuberia = new CatmullRomCurve3([[-6.5, 0.5, 0.82], [-6.5, 1, 0.82], [-6.3, 1.12, 0.8], [-5.7, 1.12, 0.6], [-5.2, 1.12, 0.4]].map((a) => new Vector3(...a)));
  const gotas = Array.from({ length: 9 }, (_, i) => { const m = suave(new SphereGeometry(0.078, 10, 8), brillo(0x36b8ff), 0, 0, 0); m.userData.d = i / 9; return m; });
  const LLUVIA = 170, lluvia = new InstancedMesh(new BoxGeometry(0.022, 0.42, 0.022), brillo(0x5aa9e6, 0.8), LLUVIA); lluvia.frustumCulled = false; extra.add(lluvia);
  const nubes = Array.from({ length: LLUVIA }, () => [-7.5 + azar() * 17, azar(), -4.6 + azar() * 9.6]);

  // Tocar un objeto de la casa lo elige; en el enchufe, tocar un aparato lo conecta
  const nada = new MeshBasicMaterial({ visible: false }), tocables = [];
  const toca = (w, h, d, x, y, z, punto, valor) => { const m = new Mesh(new BoxGeometry(w, h, d), nada); m.position.set(x, y, z); m.userData = { punto, valor }; e.add(m); m.updateMatrixWorld(); tocables.push(m); };
  toca(0.5, 0.5, 0.5, -0.3, 0.55, 0.12, 'enchufe', 'hervidor'); toca(0.5, 0.36, 0.5, -0.3, 0.52, 0.66, 'enchufe', 'plancha'); toca(0.5, 0.5, 0.74, -0.3, 0.6, 1.32, 'enchufe', 'horno'); toca(0.4, 0.8, 1, 0.02, 0.4, -1.6, 'enchufe', 'estufa'); toca(0.4, 0.6, 1, -0.4, 0.3, -0.62, 'enchufe');
  toca(1, 1.25, 0.4, 0.55, 1.55, -2.4, 'tablero'); toca(0.9, 0.7, 0.9, -3.2, 1.95, 0.8, 'luces'); toca(0.9, 0.7, 0.9, 1.6, 1.95, 0.4, 'luces'); toca(1.2, 1.9, 2.6, -6.5, 0.8, 0.4, 'bomba');
  toca(0.7, 1.4, 0.6, 3.95, 0.6, 2.4, 'cargador'); toca(1.9, 1.4, 3.9, 5.55, 0.6, 0.6, 'cargador'); toca(4.3, 0.35, 5.4, 5.42, 2.55, 0.25, 'paneles'); toca(0.9, 4.6, 0.7, 9, 2.2, 3, 'empalme');

  // ——— Circuitos: la corriente se ve correr del poste al tablero y de ahí a cada equipo ———
  const V = (...a) => new Vector3(...a);
  const T = V(0.55, 1.5, -2.36);
  const rutas = {
    empalme: [V(9, 4.3, 2.9), V(9, 3, 3.02), V(9, 1.6, 3.24), V(9, 0.1, 3.2), V(8.2, -0.1, 3.3), V(3.6, -0.1, 3.3), V(3.4, -0.1, -2.9), V(0.55, -0.05, -2.9), V(0.55, 0.6, -2.42), T],
    luces: [T, V(0.4, 2.45, -2.36), V(0.2, 2.72, -1.2), V(-1.4, 2.78, 0.2), V(-3.2, 2.76, 0.8), V(-3.2, 2.05, 0.8)],
    enchufe: [T, V(0.1, 1.1, -2.38), V(-0.35, 0.6, -2.3), V(-0.46, 0.55, -1.5), V(-0.46, 0.55, -0.72)],
    bomba: [T, V(-0.3, 2.35, -2.42), V(-3, 2.4, -2.42), V(-4.95, 2.3, -2.3), V(-5.3, 1.2, -1.2), V(-5.6, 0.1, 0.6), V(-6.4, 0.25, 1.3)],
    cargador: [T, V(1.6, 2.2, -2.4), V(3.1, 2.2, -2.3), V(3.42, 2.1, -0.6), V(3.42, 1.4, 1.6), V(3.9, 0.9, 2.3)],
    paneles: [V(5.4, 2.7, 0.2), V(4.2, 2.75, -0.8), V(3.4, 2.65, -2.2), V(1.8, 2.45, -2.4), T],
  };
  const pulsoMat = new MeshBasicMaterial({ color: 0xffc400 }); const N = 40; const pulsos = new InstancedMesh(new SphereGeometry(0.075, 10, 8), pulsoMat, N); pulsos.frustumCulled = false; e.add(pulsos);
  const curvas = Object.entries(rutas).map(([id, p]) => { const c = new CatmullRomCurve3(p, false, 'centripetal'); const m = new MeshStandardMaterial({ color: id === 'paneles' ? 0x37b36a : 0xf2902b, roughness: 0.6 }); const q = new Mesh(new TubeGeometry(c, 70, 0.026, 6), m); e.add(q); return { id, c, m, largo: c.getLength() }; });
  const total = curvas.reduce((a, c) => a + c.largo, 0); const lista = []; curvas.forEach((c) => { const n = Math.max(3, Math.round((c.largo / total) * N)); for (let i = 0; i < n && lista.length < N; i++) lista.push({ c, t: i / n }); });
  const molde = new Object3D(), punto = new Vector3(); const color = new Color();

  // ——— Luz de día y de noche ———
  const cielo = new HemisphereLight(0xffffff, 0xb7d69a, 1.55); e.add(cielo);
  const sol = new DirectionalLight(0xfff0cf, 2.5); sol.position.set(7, 12, 8); sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 11, bottom: -10, near: 1, far: 36 }); sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.035; e.add(sol);

  // ——— Cámara ———
  // marca, distancia, giro, inclinación y hacia dónde mira la cámara
  const P = {
    tablero: [V(0.55, 1.6, -2.3), 0.23, 0.16, 0.3, V(0.45, 1.3, -2.3)], enchufe: [V(-0.4, 0.6, -0.72), 0.2, 0.92, 0.52, V(-0.2, 0.42, 0)], luces: [V(-3.2, 1.95, 0.8), 0.52, 0.1, 0.34, V(-0.8, 1.45, 0.6)],
    bomba: [V(-6.5, 0.65, 1.0), 0.3, -0.5, 0.42, V(-6.2, 0.55, 0.6)], cargador: [V(3.95, 1.05, 2.5), 0.66, 0.42, 0.42, V(2.6, 0.9, 0.8)], paneles: [V(5.4, 2.7, 0.4), 0.55, 0.45, 0.72, V(5.2, 2.3, 0.4)], empalme: [V(9, 1.6, 3.2), 0.86, 0.5, 0.4, V(3.4, 0.9, 0.8)],
  };
  const centro = V(1.1, 0.35, 0.1), INI = { giro: 0.34, alt: 0.55, dist: 1 };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const a = { ...INI, mira: centro.clone() }, f = { ...INI, mira: centro.clone() };
  let lejos = 30, ancho = 1, alto = 1, energia = true, noche = false, sel = null, visible = true, rot = 0, antes = 0, cuadro = 0, dpr = Math.min(devicePixelRatio || 1, 1.75), lentos = 0, medidos = 0;
  // Lo que se está probando: punto, nivel, parte usada, aparatos, síntoma
  let prueba = {}, desde = 0, caido = false, golpe = -1e9; const conLuz = () => energia && !caido;
  const marcas = [...caja.querySelectorAll('[data-c3-marca]')]; const v = new Vector3();
  const quedaMover = () => Math.abs(f.giro - a.giro) > 0.0008 || Math.abs(f.alt - a.alt) > 0.0008 || Math.abs(f.dist - a.dist) > 0.0008 || a.mira.distanceTo(f.mira) > 0.003 || rot;
  const usa = (id) => !!prueba.activos?.includes(id);
  // Circuitos que no llevan corriente según lo que se está probando
  const mudo = (id) => (sel === 'enchufe' && id === 'enchufe' && !prueba.activos?.length) || (sel === 'bomba' && id === 'bomba' && prueba.sintoma === 'nada') || (sel === 'luces' && id === 'luces' && prueba.sintoma === 'sector');
  const sombra = () => caido || (sel === 'luces' && !!prueba.sintoma) || (sel === 'tablero' && prueba.sintoma === 'lluvia');
  // Cuánto brilla cada lámpara: 1 es lo normal
  const brilloDe = (i, s) => {
    if (sel !== 'luces' || !prueba.sintoma) return 1; const onda = quieto ? 1 : 0.5 + Math.sin(s * 2.4) * 0.5;
    if (prueba.sintoma === 'unas') return i ? 0.12 : 2.3 + onda * 0.3;
    if (prueba.sintoma === 'cambian') { const alta = quieto || s % 3 > 1.5; return i ? (alta ? 0.15 : 1) : (alta ? 2.3 : 1); }
    if (prueba.sintoma === 'todas') return 0.28;
    return i ? 1 : 0;
  };
  // Escena de cada prueba, en función del tiempo desde que se eligió
  function actuar(t, dt) {
    /* el cuadro puede traer una hora anterior al toque */ const s = quieto ? 1e6 : Math.max(0, (t - desde) / 1000), id = sel, sin = prueba.sintoma; const k = quieto ? 1 : 1 - Math.exp(-dt * 5);
    let cae = false;
    if (id === 'tablero' && sin) cae = s > { instante: 0.5, rato: 3.2, aparato: 1.5, lluvia: 1.8 }[sin];
    if ((id === 'empalme' || id === 'cargador') && prueba.nivel === 'mal') cae = s > 1.1;
    if (cae !== caido) { caido = cae; if (cae) golpe = t; ambiente(); }
    const conCalor = conLuz() && (id === 'enchufe' ? usa('estufa') : id === 'tablero' && sin === 'aparato' ? s > 1 : id === 'luces' && sin === 'cambian' ? quieto || s % 3 > 1.5 : true); calor.color.set(conCalor ? 0xff7a1f : 0x4a4f56);
    // Enchufe: se conectan los cables, y con demasiada carga se pone rojo y humea
    const enEnchufe = id === 'enchufe'; Object.entries(aparatos).forEach(([n, ps]) => ps.forEach((m) => { m.visible = enEnchufe && usa(n); }));
    const fuego = enEnchufe ? (prueba.nivel === 'mal' ? 1 : prueba.nivel === 'ojo' ? 0.3 : 0) : 0; pantallas.forEach((m, i) => { m.visible = (!enEnchufe && id !== 'tablero') || i < 3; });
    const meta = fuego < 0.5 ? frio.clone().lerp(tibio, fuego * 1.4) : quemado; placaMat.color.lerp(meta, k); cableMat.color.lerp(fuego === 1 ? quemado : tibio, k);
    humo.forEach((m) => { const q = quieto ? m.userData.d : (s * 0.32 + m.userData.d) % 1; m.visible = fuego === 1; m.position.set(-0.38 + Math.sin(q * 9 + m.userData.d * 5) * 0.09, 0.5 + q * 1.3, -0.72 + Math.cos(q * 7) * 0.07); m.scale.setScalar(0.5 + q * 1.8); m.material.opacity = 0.6 * (1 - q); });
    // Tablero: la palanca cae con un destello
    const g = quieto ? 1 : Math.min(1, (t - golpe) / 90); palanca.position.y = caido ? 0.78 - 0.14 * g : energia ? 0.78 : 0.64;
    const luzGolpe = (t - golpe) / 260; chispa.visible = !quieto && id === 'tablero' && luzGolpe >= 0 && luzGolpe < 1; if (chispa.visible) { chispa.scale.setScalar(0.5 + luzGolpe * 1.3); chispa.rotation.z = luzGolpe * 2; }
    const llueve = id === 'tablero' && sin === 'lluvia'; lluvia.visible = llueve;
    if (llueve) { nubes.forEach((n, i) => { if (!quieto) n[1] = (n[1] + dt * 1.5) % 1; molde.position.set(n[0], 5.2 - n[1] * 5.4, n[2]); molde.scale.setScalar(1); molde.updateMatrix(); lluvia.setMatrixAt(i, molde.matrix); }); lluvia.instanceMatrix.needsUpdate = true; }
    // Luces
    luces.forEach((l, i) => { const b = conLuz() ? brilloDe(i, s) : 0; l.intensity = b * (noche ? 17 : sombra() ? 12 : 3); luzMats[i].color.set(!b ? 0x8d949c : b > 1.2 ? 0xffffff : 0xfff0b8).multiplyScalar(b && b < 1 ? 0.45 + b * 0.55 : 1); focos[i].scale.setScalar(b > 1.2 ? 1.5 : 1); });
    // Bomba
    const enBomba = id === 'bomba' && sin; const ciclo = s % 5; const gira = conLuz() && (!enBomba || sin === 'sinagua' || (sin === 'apaga' && !quieto && ciclo < 2.6));
    if (!quieto) { if (gira) rotor.rotation.z += dt * 7; else if (enBomba && sin === 'zumba' && conLuz()) rotor.rotation.z = 0.5 + Math.sin(s * 70) * 0.07; }
    const calentura = enBomba && conLuz() ? (sin === 'zumba' ? Math.min(0.6, s * 0.16) : sin === 'apaga' ? (quieto ? 0.5 : ciclo < 2.6 ? ciclo * 0.2 : Math.max(0, 0.52 - (ciclo - 2.6) * 0.2)) : 0) : 0;
    fiebre.visible = calentura > 0.01; fiebre.material.opacity = calentura; fiebre.position.x = -6.5 + (sin === 'zumba' && !quieto ? Math.sin(s * 90) * 0.012 : 0);
    gotas.forEach((m) => { m.visible = id === 'bomba' && gira && sin !== 'sinagua'; if (m.visible) tuberia.getPointAt(quieto ? m.userData.d : (s * 0.45 + m.userData.d) % 1, m.position); });
    // Cargador y empalme: la corriente se ve pasar más rápido y en rojo cuando no alcanza
    pulsoMat.color.set(prueba.nivel === 'mal' && prueba.parte > 1 ? 0xff3b1f : 0xffc400); ledMat.color.set(!conLuz() ? 0x4a4f56 : id === 'cargador' && prueba.nivel === 'ojo' ? 0xffb300 : 0x37d67a);
  }
  const pintar = (t) => {
    cuadro = 0; const dt = Math.max(0, Math.min(0.05, (t - antes) / 1000 || 0.016)); const crudo = t - antes; antes = t;
    // Si el equipo no da, se baja la nitidez antes que la fluidez
    if (crudo > 4 && crudo < 400 && medidos < 90) { medidos++; if (crudo > 30) lentos++; if (medidos === 40 && lentos > 18 && dpr > 1) { dpr = 1; medidos = 0; lentos = 0; medir(); } }
    actuar(t, dt);
    if (rot) { f.giro += rot * dt * 1.9; }
    const k = quieto ? 1 : 1 - Math.exp(-dt * 11);
    a.giro += (f.giro - a.giro) * k; a.alt += (f.alt - a.alt) * k; a.dist += (f.dist - a.dist) * k; a.mira.lerp(f.mira, k);
    const d = lejos * a.dist; const sx = Math.sin(a.giro), cz = Math.cos(a.giro);
    cam.position.set(a.mira.x + sx * Math.cos(a.alt) * d, a.mira.y + Math.sin(a.alt) * d, a.mira.z + cz * Math.cos(a.alt) * d); cam.lookAt(a.mira);
    let mueve = false;
    muros.forEach((m) => { const meta = m.nx * sx + m.nz * cz > 0.02 ? 0.1 : 1; if (Math.abs(meta - m.k) > 0.004) { m.k += (meta - m.k) * (quieto ? 1 : 1 - Math.exp(-dt * 12)); mueve = true; m.g.scale.y = m.k; } });
    if (mueve) r.shadowMap.needsUpdate = true;
    if (!quieto) {
      const s = t / 1000; giroCola.rotation.y = Math.sin(s * 9) * 0.5;
      if (conLuz()) { teleMat.color.setHSL(0.55 + Math.sin(s * 0.7) * 0.12, 0.75, 0.6 + Math.sin(s * 3.1) * 0.06); lista.forEach((p) => { p.t = (p.t + (dt * (1.5 + Math.min(1.6, prueba.parte || 0) * 1.6)) / p.c.largo) % 1; }); }
      vapor.forEach((m) => { const q = (s * 0.45 + m.userData.d) % 1; m.visible = conLuz() && (sel !== 'enchufe' || usa('hervidor')); const enUso = sel === 'enchufe'; m.position.set((enUso ? -0.3 : -3.75) + Math.sin((q + m.userData.d) * 6) * 0.05, (enUso ? 0.78 : 1.28) + q * 0.6, enUso ? 0.1 : -2.1); m.scale.setScalar(0.5 + q); m.material.opacity = 0.5 * (1 - q); });
    }
    lista.forEach((p, i) => { p.c.c.getPointAt(p.t, punto); molde.position.copy(punto); molde.scale.setScalar(conLuz() && !mudo(p.c.id) ? (sel && sel !== p.c.id ? 0.55 : sel === p.c.id ? 1.5 : 1) : 0.0001); molde.updateMatrix(); pulsos.setMatrixAt(i, molde.matrix); }); pulsos.count = lista.length; pulsos.instanceMatrix.needsUpdate = true;
    r.render(e, cam);
    for (const m of marcas) { v.copy(P[m.dataset.c3Marca][0]).project(cam); m.style.transform = `translate(${((v.x + 1) / 2) * ancho}px, ${((1 - v.y) / 2) * alto}px)`; }
    if (visible && !document.hidden && (!quieto || quedaMover())) pedir();
  };
  const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(pintar); };
  function medir() {
    const b = lienzo.parentElement.getBoundingClientRect(); ancho = b.width || 1; alto = b.height || 1;
    r.setPixelRatio(dpr); r.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.updateProjectionMatrix(); lejos = Math.max(25, 38.5 / cam.aspect); pedir();
  }
  new ResizeObserver(medir).observe(caja); medir(); r.shadowMap.needsUpdate = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) { antes = performance.now(); pedir(); } }).observe(caja);
  document.addEventListener('visibilitychange', () => { antes = performance.now(); pedir(); });

  const api = {
    girar(q) { f.giro += q; pedir(); },
    girando(q) { rot = q; pedir(); },
    inclinar(q) { f.alt = Math.min(1.35, Math.max(0.14, f.alt + q)); pedir(); },
    acercar(q) { const n = Math.min(1.3, Math.max(0.16, f.dist * q)); const cambio = Math.abs(n - f.dist) > 0.0005; f.dist = n; if (f.dist > 0.95) f.mira.lerp(centro, 0.35); pedir(); return cambio; },
    elegir(id) {
      if (id !== sel) { prueba = {}; desde = performance.now(); if (caido) { caido = false; } }
      sel = id; const p = P[id]; const cerca = (g) => a.giro + Math.atan2(Math.sin(g - a.giro), Math.cos(g - a.giro));
      if (p) { f.mira.copy(p[4]); f.dist = p[1]; f.giro = cerca(p[2]); f.alt = p[3]; } else { f.mira.copy(centro); f.dist = INI.dist; f.alt = INI.alt; f.giro = cerca(INI.giro); }
      curvas.forEach((c) => { c.m.color.set(id && c.id !== id ? 0xc9b99a : c.id === 'paneles' ? 0x37b36a : 0xf2902b); });
      marcas.forEach((m) => m.classList.toggle('activa', m.dataset.c3Marca === id)); caja.classList.toggle('cerca', !!p); paneles.forEach((q) => { q.visible = true; }); ambiente();
    },
    // Lo que respondió el panel: la casa lo muestra desde el principio
    estado(s) {
      prueba = s || {}; desde = performance.now(); if (sel === 'paneles') paneles.forEach((q, i) => { q.visible = !prueba.paneles || i < prueba.paneles; }); ambiente();
    },
    luz(si) { energia = si; ambiente(); },
    noche(si) { noche = si; ambiente(); },
  };
  function ambiente() {
    const penumbra = !noche && sombra();
    cielo.intensity = noche ? 0.5 : penumbra ? 0.75 : 1.55; cielo.color.set(noche ? 0x7f9bd6 : penumbra ? 0xb9c9ee : 0xffffff); cielo.groundColor.set(noche ? 0x24344f : penumbra ? 0x55657f : 0xb7d69a);
    sol.intensity = noche ? 0.55 : penumbra ? 0.8 : 2.5; sol.color.set(noche || penumbra ? 0x9db8ff : 0xfff0cf);
    teleMat.color.set(conLuz() ? 0x58b4ea : 0x1c232d); caja.classList.toggle('noche', noche); caja.classList.toggle('penumbra', penumbra); r.shadowMap.needsUpdate = true; pedir();
  }
  ambiente();

  // Mouse: arrastrar gira e inclina; la rueda acerca una vez que haces clic
  // en la casa, para no atrapar a quien solo baja por la página.
  // Dedo: de lado gira, arriba y abajo sigue moviendo la página; dos dedos acercan.
  const dedos = new Map(); let sep = 0, activo = false;
  const rayo = new Raycaster(), donde = new Vector2(); let inicio = null;
  const bajo = (ev) => { const b = lienzo.getBoundingClientRect(); donde.set(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2); rayo.setFromCamera(donde, cam); const sinLampara = sel === 'enchufe' || sel === 'tablero'; return rayo.intersectObjects(tocables, false).map((x) => x.object.userData).find((q) => !(sinLampara && q.punto === 'luces')); };
  lienzo.addEventListener('pointerdown', (ev) => { dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); inicio = dedos.size === 1 ? [ev.clientX, ev.clientY] : null; activo = true; caja.classList.add('activa'); try { lienzo.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } });
  lienzo.addEventListener('pointermove', (ev) => {
    const p = dedos.get(ev.pointerId); if (!p) { if (ev.pointerType === 'mouse') lienzo.style.cursor = bajo(ev) ? 'pointer' : ''; return; }
    if (inicio && Math.hypot(ev.clientX - inicio[0], ev.clientY - inicio[1]) > 8) inicio = null; const dx = ev.clientX - p[0], dy = ev.clientY - p[1]; dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2) { const [x, y] = [...dedos.values()]; const s = Math.hypot(x[0] - y[0], x[1] - y[1]); if (sep) api.acercar(sep / s); sep = s; return; }
    api.girar(-dx * 0.0085); if (ev.pointerType === 'mouse') api.inclinar(dy * 0.005);
  });
  lienzo.addEventListener('pointerup', (ev) => { const q = inicio && bajo(ev); inicio = null; if (q) alElegir(q.punto, q.valor); });
  const suelta = (ev) => { dedos.delete(ev.pointerId); sep = 0; }; ['pointerup', 'pointercancel'].forEach((n) => lienzo.addEventListener(n, suelta));
  caja.addEventListener('pointerleave', () => { if (!dedos.size) { activo = false; caja.classList.remove('activa'); } });
  caja.addEventListener('wheel', (ev) => { if (!activo && !ev.ctrlKey) return; if (api.acercar(Math.exp(Math.max(-60, Math.min(60, ev.deltaY)) * 0.0035))) ev.preventDefault(); }, { passive: false });
  marcas.forEach((m) => m.addEventListener('click', () => alElegir(m.dataset.c3Marca)));
  return api;
}
