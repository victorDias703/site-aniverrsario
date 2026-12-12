/* Buquê de margaridas em 3D, que se abre conforme a página rola.
   Modelado em código a partir da foto de referência (fotos/buque.jpg):
   papel kraft amassado, papel creme, margaridas brancas de miolo amarelo,
   eucalipto e laço de cetim verde-oliva. Você não precisa editar este arquivo. */
import * as THREE from "three";

const secao = document.getElementById("buque");
const cena = document.getElementById("buque-cena");
const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- utilidades ---------------- */
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const trecho = (p, a, b) => limitar((p - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const suave = (t) => t * t * (3 - 2 * t);
const saida = (t) => 1 - Math.pow(1 - t, 3);
const entradaSaida = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const salto = (t) => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

function aleatorio(semente) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = aleatorio(20270104);

function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = suave(x - xi), v = suave(y - yi);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
const ruidoFractal = (x, y) => ruido(x, y) * 0.6 + ruido(x * 2.3, y * 2.3) * 0.3 + ruido(x * 5.1, y * 5.1) * 0.1;

const CIMA = new THREE.Vector3(0, 1, 0);

/* ---------------- texturas de papel (desenhadas em canvas) ---------------- */
function canvasPapel(base, escura, clara, tracos, semente) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  const r = aleatorio(semente);
  for (let i = 0; i < tracos; i++) {
    const x = r() * 512, y = r() * 512, a = r() * Math.PI, l = 5 + r() * 16;
    g.strokeStyle = r() < 0.5 ? escura : clara;
    g.globalAlpha = 0.16 + r() * 0.26;
    g.lineWidth = 0.7 + r() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return c;
}
function textura(canvas, repX, repY, cor) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------- geometrias ---------------- */

// Uma folha de papel curvada em volta do eixo do buquê, abrindo para cima.
function folhaPapel({ centro, abertura, rBase, rTopo, yBase, altura, bico, dobra = 0.12, amassado = 0.05, semente = 0 }) {
  const g = new THREE.PlaneGeometry(1, 1, 30, 30);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5;
    const v = pos.getY(i) + 0.5;
    const lado = Math.abs(2 * u - 1);
    const vv = v * (1 - bico * Math.pow(lado, 1.15));
    const theta = centro + (u - 0.5) * abertura;
    let r = rBase + (rTopo - rBase) * Math.pow(vv, 0.82);
    r += dobra * suave(trecho(vv, 0.68, 1));               // borda virada para fora
    r += 0.05 * Math.pow(lado, 3) * vv;                    // laterais levemente soltas
    r += amassado * (ruidoFractal(u * 7 + semente, vv * 6 + semente) - 0.5) * (0.3 + vv);
    pos.setXYZ(i, r * Math.sin(theta), yBase + altura * vv, r * Math.cos(theta));
  }
  g.computeVertexNormals();
  return g;
}

// Fita (laço): uma tira com largura, seguindo uma curva.
function fita(pontos, largura, dica, torcao = 0, segs = 72) {
  const curva = new THREE.CatmullRomCurve3(pontos);
  const pos = [], uv = [], idx = [];
  const lado = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curva.getPointAt(t);
    const tan = curva.getTangentAt(t);
    lado.copy(dica).addScaledVector(tan, -dica.dot(tan)).normalize();
    if (torcao) lado.applyAxisAngle(tan, torcao * t);
    const w = largura * 0.5 * (1 - 0.15 * Math.sin(t * Math.PI));
    pos.push(p.x - lado.x * w, p.y - lado.y * w, p.z - lado.z * w, p.x + lado.x * w, p.y + lado.y * w, p.z + lado.z * w);
    uv.push(0, t, 1, t);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Pétala de margarida: comprida, com ponta dentada, base esverdeada.
function geometriaPetala() {
  const L = 0.14, W = 0.034;
  const s = new THREE.Shape();
  s.moveTo(0, -0.004);
  s.bezierCurveTo(L * 0.3, -W * 0.55, L * 0.82, -W * 0.56, L, -W * 0.22);
  s.lineTo(L * 0.955, 0);
  s.lineTo(L, W * 0.22);
  s.bezierCurveTo(L * 0.82, W * 0.56, L * 0.3, W * 0.55, 0, 0.004);
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 8);
  g.rotateX(-Math.PI / 2); // comprimento em +X, face para +Y
  const pos = g.attributes.position;
  const cores = [];
  const base = new THREE.Color("#DCDDB4"), ponta = new THREE.Color("#FFFFFF"), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const k = x / L;
    pos.setY(i, -0.02 * k * k + 0.007 * Math.pow(z / (W * 0.5), 2)); // ponta cai, bordas sobem
    c.copy(base).lerp(ponta, suave(trecho(k, 0.05, 0.4)));
    cores.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3));
  g.computeVertexNormals();
  return g;
}

function geometriaMiolo() {
  const g = new THREE.SphereGeometry(0.043, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, 0.62, 1);
  const pos = g.attributes.position;
  const cores = [];
  const topo = new THREE.Color("#B7A43A"), borda = new THREE.Color("#F0BA1E"), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = pos.getY(i) / (0.043 * 0.62);
    c.copy(borda).lerp(topo, suave(trecho(k, 0.55, 1)));
    // granulado do miolo
    const n = hash(pos.getX(i) * 900, pos.getZ(i) * 900) * 0.12;
    cores.push(c.r * (0.94 + n), c.g * (0.94 + n), c.b * (0.94 + n));
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3));
  return g;
}

/* ---------------- montagem ---------------- */
function montar() {
  const kraftCanvas = canvasPapel("#A07A55", "#6A4A2F", "#CDAA82", 2600, 7);
  const cremeCanvas = canvasPapel("#EFE5D3", "#CDBFA6", "#FFFFFF", 700, 11);

  const mat = {
    kraft: new THREE.MeshStandardMaterial({
      map: textura(kraftCanvas, 3, 2, true), bumpMap: textura(kraftCanvas, 3, 2, false),
      bumpScale: 1.4, roughness: 0.93, side: THREE.DoubleSide
    }),
    creme: new THREE.MeshStandardMaterial({
      map: textura(cremeCanvas, 2, 2, true), bumpMap: textura(cremeCanvas, 2, 2, false),
      bumpScale: 0.6, roughness: 0.86, side: THREE.DoubleSide
    }),
    fita: new THREE.MeshPhysicalMaterial({
      color: "#6E6C4C", roughness: 0.36, sheen: 1, sheenColor: new THREE.Color("#C9C79F"),
      sheenRoughness: 0.35, side: THREE.DoubleSide
    }),
    petala: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }),
    miolo: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    verde: new THREE.MeshStandardMaterial({ color: "#3E4A31", roughness: 1 }),
    caule: new THREE.MeshStandardMaterial({ color: "#6F7C5A", roughness: 0.8 }),
    eucalipto: [
      new THREE.MeshStandardMaterial({ color: "#8AA59C", roughness: 0.72, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: "#77928A", roughness: 0.72, side: THREE.DoubleSide })
    ]
  };

  const buque = new THREE.Group();

  // --- embrulho: kraft por fora, creme por dentro, uma aba creme na frente
  const embrulho = new THREE.Group();
  buque.add(embrulho);
  for (let k = 0; k < 6; k++) {
    embrulho.add(new THREE.Mesh(folhaPapel({
      centro: k * (Math.PI / 3) + (rnd() - 0.5) * 0.3,
      abertura: 1.55,
      rBase: 0.13 + k * 0.004,
      rTopo: 1.16 + rnd() * 0.12 + k * 0.014,
      yBase: -0.8,
      altura: 1.6 + rnd() * 0.14,
      bico: 0.22 + rnd() * 0.14,
      semente: k * 13
    }), mat.kraft));
  }
  for (let k = 0; k < 5; k++) {
    embrulho.add(new THREE.Mesh(folhaPapel({
      centro: (k + 0.5) * (Math.PI * 2 / 5) + (rnd() - 0.5) * 0.3,
      abertura: 1.5,
      rBase: 0.11,
      rTopo: 1.02 + rnd() * 0.08,
      yBase: -0.76,
      altura: 1.86 + rnd() * 0.12,
      bico: 0.5,
      dobra: 0.06,
      amassado: 0.025,
      semente: 40 + k * 7
    }), mat.creme));
  }
  embrulho.add(new THREE.Mesh(folhaPapel({
    centro: 0.15, abertura: 1.7, rBase: 0.2, rTopo: 1.16, yBase: -0.8, altura: 1.3,
    bico: 0.5, dobra: 0.02, amassado: 0.02, semente: 91
  }), mat.creme));

  // massa verde por baixo das flores, para o buquê não parecer oco
  const verde = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat.verde);
  verde.scale.set(1, 0.42, 1);
  verde.position.y = 0.66;
  embrulho.add(verde);

  // --- parte de baixo: cabo de kraft e laço de cetim
  const perfil = [[0.13, -0.78], [0.135, -0.92], [0.15, -1.12], [0.17, -1.36], [0.2, -1.6], [0.235, -1.78], [0.27, -1.85]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const cabo = new THREE.LatheGeometry(perfil, 48);
  {
    const pos = cabo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(x, z);
      const k = 1 + 0.12 * (ruidoFractal(ang * 2.2 + 5, y * 5) - 0.5);
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
    }
    cabo.computeVertexNormals();
  }
  buque.add(new THREE.Mesh(cabo, mat.kraft));

  const cinta = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.146, 0.08, 48, 1, true), mat.fita);
  cinta.position.y = -0.8;
  buque.add(cinta);

  const no = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), mat.fita);
  no.scale.set(1.15, 0.85, 0.6);
  no.position.set(0, -0.805, 0.165);
  buque.add(no);

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const vertical = V(0, 1, 0), horizontal = V(1, 0, 0);
  const lacos = [
    fita([V(0, -0.8, 0.18), V(-0.14, -0.74, 0.25), V(-0.36, -0.66, 0.27), V(-0.55, -0.69, 0.19), V(-0.57, -0.8, 0.07), V(-0.38, -0.86, 0.08), V(-0.14, -0.84, 0.15), V(0, -0.81, 0.18)], 0.12, vertical),
    fita([V(0, -0.8, 0.18), V(0.14, -0.75, 0.25), V(0.38, -0.69, 0.26), V(0.58, -0.74, 0.17), V(0.57, -0.86, 0.05), V(0.36, -0.9, 0.08), V(0.14, -0.85, 0.15), V(0, -0.81, 0.18)], 0.12, vertical),
    fita([V(-0.02, -0.82, 0.19), V(-0.08, -0.97, 0.25), V(-0.13, -1.18, 0.27), V(-0.11, -1.42, 0.28), V(-0.18, -1.66, 0.28), V(-0.22, -1.9, 0.26)], 0.1, horizontal, 0.9),
    fita([V(0.02, -0.82, 0.19), V(0.09, -0.98, 0.24), V(0.18, -1.17, 0.25), V(0.25, -1.38, 0.26), V(0.32, -1.6, 0.27)], 0.1, horizontal, -0.7)
  ];
  lacos.forEach((g) => buque.add(new THREE.Mesh(g, mat.fita)));

  // --- eucalipto: ramos de folhas redondas saindo entre as flores
  const geoFolha = new THREE.CircleGeometry(1, 20);
  const ramos = [];
  const nRamos = 7;
  for (let i = 0; i < nRamos; i++) {
    const phi = (i / nRamos) * Math.PI * 2 + rnd() * 0.4;
    const r0 = 0.55 + rnd() * 0.2;
    const base = V(r0 * Math.sin(phi), 0.66, r0 * Math.cos(phi));
    const phi2 = phi + (rnd() - 0.5) * 0.5;
    const alto = i === 2;
    const meio = alto ? V(0.45 * Math.sin(phi2), 1.15, 0.45 * Math.cos(phi2)) : V(1.05 * Math.sin(phi2), 0.88, 1.05 * Math.cos(phi2));
    const ponta = alto
      ? V(0.55 * Math.sin(phi2), 1.42, 0.55 * Math.cos(phi2))
      : V(1.3 * Math.sin(phi2), 0.95 + rnd() * 0.3, 1.3 * Math.cos(phi2));
    const curva = new THREE.CatmullRomCurve3([V(0, 0, 0), meio.sub(base), ponta.sub(base)]);
    const grupo = new THREE.Group();
    grupo.position.copy(base);
    grupo.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 24, 0.008, 5), mat.caule));

    const folhas = [0.3, 0.42, 0.54, 0.66, 0.78, 0.9];
    folhas.forEach((t, j) => {
      [-1, 1].forEach((sinal) => {
        if (j === folhas.length - 1 && sinal === 1) return;
        const p = curva.getPointAt(t);
        const tan = curva.getTangentAt(t);
        const lado = new THREE.Vector3().crossVectors(tan, CIMA);
        if (lado.lengthSq() < 1e-4) lado.set(1, 0, 0);
        lado.normalize().multiplyScalar(sinal);
        const eixoZ = new THREE.Vector3().crossVectors(lado, tan).normalize();
        const tam = 0.15 * (1.15 - 0.5 * t) * (0.85 + rnd() * 0.3);
        const folha = new THREE.Mesh(geoFolha, mat.eucalipto[(i + j + (sinal > 0 ? 1 : 0)) % 2]);
        folha.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(lado, tan, eixoZ));
        folha.rotateY((rnd() - 0.5) * 0.9);
        folha.position.copy(p).addScaledVector(lado, tam * 0.95);
        folha.scale.set(tam, tam * 0.88, 1);
        grupo.add(folha);
      });
    });
    const pontaFolha = new THREE.Mesh(geoFolha, mat.eucalipto[0]);
    const pFim = curva.getPointAt(1), tFim = curva.getTangentAt(1);
    pontaFolha.quaternion.setFromUnitVectors(V(0, 1, 0), tFim);
    pontaFolha.position.copy(pFim).addScaledVector(tFim, 0.03);
    pontaFolha.scale.set(0.035, 0.04, 1);
    grupo.add(pontaFolha);

    grupo.scale.setScalar(0.0001);
    buque.add(grupo);
    ramos.push({ grupo, atraso: i / nRamos });
  }

  // --- margaridas (instanciadas: centenas de pétalas em uma chamada só)
  const N = 27, EXT = 16, INT = 12, PET = EXT + INT;
  const margaridas = [];
  for (let i = 0; i < N; i++) {
    const r = 0.9 * Math.sqrt((i + 0.5) / N);
    const phi = i * 2.39996 + 0.3;
    const x = r * Math.sin(phi), z = r * Math.cos(phi);
    const y = 0.8 + 0.42 * (1 - Math.pow(r / 1.0, 2));
    const normal = V(0.85 * x, 1, 0.85 * z + 0.25).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(CIMA, normal);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(normal, rnd() * Math.PI * 2));
    const petalas = [];
    for (let j = 0; j < EXT; j++) petalas.push({ ang: (j / EXT) * Math.PI * 2 + rnd() * 0.14, alt: 0, aberta: 0.08 + rnd() * 0.14, comp: 0.9 + rnd() * 0.22 });
    for (let j = 0; j < INT; j++) petalas.push({ ang: ((j + 0.5) / INT) * Math.PI * 2 + rnd() * 0.1, alt: 1, aberta: 0.55 + rnd() * 0.18, comp: 0.68 + rnd() * 0.14 });
    margaridas.push({ pos: V(x, y, z), q, escala: 1.25 + rnd() * 0.3, raio: r, petalas });
  }
  margaridas.sort((a, b) => a.raio - b.raio).forEach((m, k) => { m.ordem = k / (N - 1); });

  const instPetalas = new THREE.InstancedMesh(geometriaPetala(), mat.petala, N * PET);
  const instMiolos = new THREE.InstancedMesh(geometriaMiolo(), mat.miolo, N);
  instPetalas.frustumCulled = false;
  instMiolos.frustumCulled = false;
  buque.add(instPetalas, instMiolos);

  const mP = new THREE.Matrix4(), mT = new THREE.Matrix4(), mR = new THREE.Matrix4();
  const SUMIDA = new THREE.Matrix4().makeScale(0, 0, 0);
  const vS = new THREE.Vector3(), vC = new THREE.Vector3();
  const MAX_SOLTAS = 6; // pétalas que cada margarida pode perder de verdade
  margaridas.forEach((m) => { m.mD = new THREE.Matrix4(); m.b = 0; m.abrir = 0; m.soltas = 0; });

  function matrizPetala(m, pt, out) {
    out.makeRotationZ(mix(1.45, pt.aberta, m.abrir)).scale(vC.set(pt.comp, 1, 1));
    out.premultiply(mT.makeTranslation(0.026, 0.008 + pt.alt * 0.007, 0));
    out.premultiply(mR.makeRotationY(pt.ang));
    return out.premultiply(m.mD);
  }

  function atualizarFlores(p) {
    let n = 0;
    margaridas.forEach((m, k) => {
      const ini = 0.14 + 0.38 * m.ordem;
      const b = trecho(p, ini, ini + 0.2);
      m.b = b;
      // a flor se fechou (rolou para cima): as pétalas voltam
      if (b < 0.98 && m.soltas) { m.soltas = 0; m.petalas.forEach((pt) => { pt.solta = false; }); }
      const s = Math.max(0.0001, m.escala * (b <= 0 ? 0 : salto(b)));
      m.abrir = saida(trecho(b, 0.2, 1));
      m.mD.compose(m.pos, m.q, vS.set(s, s, s));
      mP.copy(m.mD).multiply(mT.makeTranslation(0, 0.004, 0));
      instMiolos.setMatrixAt(k, mP);
      for (const pt of m.petalas) {
        instPetalas.setMatrixAt(n++, pt.solta ? SUMIDA : matrizPetala(m, pt, mP));
      }
    });
    instPetalas.instanceMatrix.needsUpdate = true;
    instMiolos.instanceMatrix.needsUpdate = true;
  }

  // Tira uma pétala de uma margarida aberta e devolve onde ela estava no mundo 3D.
  const mW = new THREE.Matrix4();
  function arrancarPetala() {
    const abertas = margaridas.filter((m) => m.b >= 0.98);
    if (!abertas.length) return null;
    const m = abertas[Math.floor(Math.random() * abertas.length)];
    let pt = null;
    if (m.soltas < MAX_SOLTAS) {
      const presas = m.petalas.filter((x) => !x.alt && !x.solta);
      if (presas.length) {
        pt = presas[Math.floor(Math.random() * presas.length)];
        pt.solta = true;
        m.soltas++;
      }
    }
    // depois do limite, a flor continua soltando "cópias", sem ficar careca
    if (!pt) pt = m.petalas[Math.floor(Math.random() * EXT)];
    matrizPetala(m, pt, mW).premultiply(instPetalas.matrixWorld);
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), escala = new THREE.Vector3();
    mW.decompose(pos, quat, escala);
    const meio = new THREE.Vector3(0.07, 0, 0).applyMatrix4(mW);
    return { pos: meio, quat, escala };
  }

  function aplicar(p, tempo) {
    const aberto = saida(trecho(p, 0, 0.24));
    const sxz = mix(0.5, 1, aberto);
    embrulho.scale.set(sxz, 1, sxz);

    ramos.forEach((r) => {
      const t = saida(trecho(p, 0.06 + r.atraso * 0.22, 0.34 + r.atraso * 0.22));
      r.grupo.scale.setScalar(Math.max(0.0001, t));
    });

    atualizarFlores(p);

    const entrada = saida(trecho(p, 0, 0.2));
    const giro = entradaSaida(trecho(p, 0, 0.8));
    buque.position.y = mix(-0.35, 0, entrada);
    buque.rotation.set(0.22, (1 - giro) * -Math.PI * 1.6 + Math.sin(tempo * 0.6) * 0.045, Math.sin(tempo * 0.45) * 0.015);
  }

  return { buque, aplicar, arrancarPetala };
}

/* ---------------- pétalas soltas, caindo por cima da página ---------------- */
function criarChuva() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.className = "petalas-soltas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  document.body.append(renderer.domElement);

  // câmera em pixels: x para a direita, y para baixo (com sinal trocado)
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  camera.position.z = 1000;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfffaf4, 0xe6d4cc, 1.6));
  const luz = new THREE.DirectionalLight(0xfff0e2, 2.0);
  luz.position.set(300, 800, 700);
  scene.add(luz, new THREE.AmbientLight(0xffffff, 0.6));

  const geo = geometriaPetala();
  geo.translate(-0.07, 0, 0); // gira em torno do meio da pétala, não da base
  const MAX = 240;
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), MAX);
  inst.count = 0;
  inst.frustumCulled = false;
  scene.add(inst);

  let w = 1, h = 1;
  function ajustar() {
    w = document.documentElement.clientWidth;
    h = document.documentElement.clientHeight;
    renderer.setSize(w, h, false);
    camera.right = w;
    camera.bottom = -h;
    camera.updateProjectionMatrix();
  }
  ajustar();
  window.addEventListener("resize", ajustar);

  const petalas = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3();

  function adicionar({ x, y, quat, escala, lado }) {
    if (petalas.length >= MAX) petalas.shift();
    const r = Math.random;
    petalas.push({
      x, y, quat, escala,
      vx: (r() - 0.5) * 70 + lado * 45,
      vy: -15 - r() * 35,                       // um pulinho ao se soltar
      queda: 55 + r() * 60,                      // velocidade final de queda (px/s)
      vento: (r() - 0.35) * 40,
      balanco: 18 + r() * 40, freq: 1.4 + r() * 2.2, fase: r() * 6.28,
      eixo: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
      giro: 1.4 + r() * 3.2,
      idade: 0, vida: 9 + r() * 5
    });
  }

  function passo(dt, rolagem) {
    for (let i = petalas.length - 1; i >= 0; i--) {
      const p = petalas[i];
      p.idade += dt;
      p.vy += (p.queda - p.vy) * Math.min(1, dt * 1.5);
      p.vx += (p.vento - p.vx) * Math.min(1, dt * 0.7);
      p.x += (p.vx + Math.sin(p.idade * p.freq + p.fase) * p.balanco) * dt;
      p.y += p.vy * dt + Math.abs(rolagem) * 0.18; // rolar sacode as pétalas para baixo
      p.quat.multiply(q.setFromAxisAngle(p.eixo, p.giro * dt));
      if (p.idade > p.vida || p.y > h + 80) petalas.splice(i, 1);
    }
    petalas.forEach((p, i) => {
      const some = 1 - suave(trecho(p.idade, p.vida - 0.8, p.vida));
      m.compose(v.set(p.x, -p.y, 0), p.quat, e.copy(p.escala).multiplyScalar(some));
      inst.setMatrixAt(i, m);
    });
    inst.count = petalas.length;
    inst.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  return { adicionar, passo, vivas: () => petalas.length };
}

/* ---------------- cena, câmera, luz ---------------- */
function iniciar() {
  if (!secao || !cena) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return; // sem WebGL: fica a foto de reserva
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.setAttribute("aria-hidden", "true");
  cena.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xfff3ea, 0x6a4a3c, 1.3));
  const chave = new THREE.DirectionalLight(0xfff0e2, 2.7);
  chave.position.set(2.5, 4, 5);
  const contra = new THREE.DirectionalLight(0xffb38a, 1.8); // a luz da vela, por trás
  contra.position.set(-4, 2, -3);
  const preenchimento = new THREE.DirectionalLight(0xfff4ea, 0.7);
  preenchimento.position.set(-3, -1, 4);
  scene.add(chave, contra, preenchimento, new THREE.AmbientLight(0xffffff, 0.22));

  const { buque, aplicar, arrancarPetala } = montar();
  const chuva = reduzirMovimento ? null : criarChuva();
  scene.add(buque);

  function ajustarTamanho() {
    const w = cena.clientWidth, h = cena.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(15));
    const dist = Math.max(6.9, 2.9 / (2 * meiaAltura * camera.aspect));
    camera.position.set(0, 0.35, dist);
    camera.lookAt(0, -0.22, 0);
    camera.updateProjectionMatrix();
  }

  function progresso() {
    if (reduzirMovimento) return 1;
    const r = secao.getBoundingClientRect();
    const total = r.height - document.documentElement.clientHeight;
    return total > 0 ? limitar(-r.top / total) : 1;
  }

  let pSuave = progresso();
  let visivel = false;
  let pedido = 0;
  let ultimoMs = performance.now();
  let ultimaRolagem = window.scrollY;
  let acumulado = 0;
  const PX_POR_PETALA = 14; // a cada ~14px rolados, uma pétala se solta

  // posição de uma pétala do buquê na tela, em pixels
  const meiaAltura = Math.tan(THREE.MathUtils.degToRad(15));
  function naTela(solta, caixa) {
    const ndc = solta.pos.clone().project(camera);
    const pxPorUnidade = caixa.height / (2 * camera.position.z * meiaAltura);
    return {
      x: caixa.left + (ndc.x + 1) / 2 * caixa.width,
      y: caixa.top + (1 - ndc.y) / 2 * caixa.height,
      quat: solta.quat,
      escala: solta.escala.multiplyScalar(pxPorUnidade),
      lado: Math.sign(ndc.x) || 1
    };
  }

  function desenhar(ms) {
    pedido = 0;
    const dt = Math.min(0.05, Math.max(0, (ms - ultimoMs) / 1000));
    ultimoMs = ms;
    const rolagem = window.scrollY - ultimaRolagem;
    ultimaRolagem = window.scrollY;

    if (visivel) {
      const alvo = progresso();
      pSuave += (alvo - pSuave) * 0.14;
      if (Math.abs(alvo - pSuave) < 0.0005) pSuave = alvo;
      aplicar(pSuave, reduzirMovimento ? 0 : ms / 1000);
      secao.classList.toggle("revelado", pSuave > 0.7);
      renderer.render(scene, camera);

      // rolar faz o buquê soltar pétalas, na medida da rolagem
      if (chuva && pSuave > 0.4) {
        const caixa = cena.getBoundingClientRect();
        const buqueNaTela = caixa.bottom > 0 && caixa.top < document.documentElement.clientHeight;
        acumulado += buqueNaTela ? Math.abs(rolagem) / PX_POR_PETALA : 0;
        let n = Math.min(4, Math.floor(acumulado));
        acumulado -= n;
        while (n-- > 0) {
          const solta = arrancarPetala();
          if (!solta) { acumulado = 0; break; }
          chuva.adicionar(naTela(solta, caixa));
        }
      } else {
        acumulado = 0;
      }
    }

    if (chuva && chuva.vivas()) chuva.passo(dt, rolagem);

    const continuar = !reduzirMovimento && (visivel || (chuva && chuva.vivas()));
    if (continuar) pedido = requestAnimationFrame(desenhar);
  }
  const pedir = () => {
    if (pedido) return;
    ultimoMs = performance.now();
    ultimaRolagem = window.scrollY;
    pedido = requestAnimationFrame(desenhar);
  };

  secao.classList.add("tem-3d");
  if (reduzirMovimento) secao.classList.add("estatico");
  window.dispatchEvent(new Event("resize")); // a altura da página mudou

  new ResizeObserver(() => { ajustarTamanho(); pedir(); }).observe(cena);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir(); }, { rootMargin: "200px 0px" }).observe(secao);
  ajustarTamanho();
  pedir();
}

iniciar();
