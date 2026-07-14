// Genera los 12 STL definitivos del catálogo en stl/.
// v2: alas y cola trapezoidales con barrido, motores conectados por pilones,
// fuselaje más redondeado, y grosor mínimo garantizado para que sea imprimible.
const fs = require("fs");
const path = require("path");

const OUT_DIR = path.join(__dirname, "stl");
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR);

function box(cx, cy, cz, sx, sy, sz) {
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const v = [
    [cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz],
    [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz],
    [cx - hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz + hz],
    [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz],
  ];
  const faces = [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2],
    [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0],
  ];
  return faces.map(f => f.map(i => v[i]));
}

// Frustum extruido en Y (para alas y estabilizador horizontal): dos rectángulos
// de distinto tamaño (chord x thick) en y0 e y1, con barrido opcional en X.
function frustumY(cx, y0, y1, chord0, thick0, chord1, thick1, sweepDx = 0, cz = 0) {
  const v = [
    [cx - chord0 / 2, y0, cz - thick0 / 2], [cx + chord0 / 2, y0, cz - thick0 / 2],
    [cx + chord0 / 2, y0, cz + thick0 / 2], [cx - chord0 / 2, y0, cz + thick0 / 2],
    [cx + sweepDx - chord1 / 2, y1, cz - thick1 / 2], [cx + sweepDx + chord1 / 2, y1, cz - thick1 / 2],
    [cx + sweepDx + chord1 / 2, y1, cz + thick1 / 2], [cx + sweepDx - chord1 / 2, y1, cz + thick1 / 2],
  ];
  const faces = [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2],
    [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0],
  ];
  return faces.map(f => f.map(i => v[i]));
}

// Igual que frustumY pero extruido en Z (para la deriva vertical).
function frustumZ(cx, z0, z1, chordX0, chordY0, chordX1, chordY1, sweepDx = 0, cy = 0) {
  const v = [
    [cx - chordX0 / 2, cy - chordY0 / 2, z0], [cx + chordX0 / 2, cy - chordY0 / 2, z0],
    [cx + chordX0 / 2, cy + chordY0 / 2, z0], [cx - chordX0 / 2, cy + chordY0 / 2, z0],
    [cx + sweepDx - chordX1 / 2, cy - chordY1 / 2, z1], [cx + sweepDx + chordX1 / 2, cy - chordY1 / 2, z1],
    [cx + sweepDx + chordX1 / 2, cy + chordY1 / 2, z1], [cx + sweepDx - chordX1 / 2, cy + chordY1 / 2, z1],
  ];
  const faces = [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2],
    [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0],
  ];
  return faces.map(f => f.map(i => v[i]));
}

function cylinderX(cx, cy, cz, length, radius, segments = 20) {
  const tris = [];
  const x0 = cx - length / 2, x1 = cx + length / 2;
  const ring = (x) => Array.from({ length: segments }, (_, k) => {
    const a = (k / segments) * Math.PI * 2;
    return [x, cy + radius * Math.cos(a), cz + radius * Math.sin(a)];
  });
  const r0 = ring(x0), r1 = ring(x1);
  for (let k = 0; k < segments; k++) {
    const k2 = (k + 1) % segments;
    tris.push([r0[k], r1[k], r1[k2]]);
    tris.push([r0[k], r1[k2], r0[k2]]);
  }
  const c0 = [x0, cy, cz], c1 = [x1, cy, cz];
  for (let k = 0; k < segments; k++) {
    const k2 = (k + 1) % segments;
    tris.push([c0, r0[k2], r0[k]]);
    tris.push([c1, r1[k], r1[k2]]);
  }
  return tris;
}

function fuselage(length, maxRadius, cy = 0, cz = 0, segments = 20) {
  // Más escalones que la v1 -> nariz y cola más redondeadas, menos "poligonales".
  const xFracs = [0, 0.045, 0.10, 0.18, 0.75, 0.87, 0.95, 1.0];
  const rFracs = [0, 0.45, 0.78, 1.0, 1.0, 0.75, 0.40, 0];
  const rings = xFracs.map((xf, i) => {
    const x = xf * length;
    const r = rFracs[i] * maxRadius;
    return Array.from({ length: segments }, (_, k) => {
      const a = (k / segments) * Math.PI * 2;
      return [x, cy + r * Math.cos(a), cz + r * Math.sin(a)];
    });
  });
  const tris = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1];
    for (let k = 0; k < segments; k++) {
      const k2 = (k + 1) % segments;
      tris.push([a[k], b[k], b[k2]]);
      tris.push([a[k], b[k2], a[k2]]);
    }
  }
  return tris;
}

function buildJet(dim) {
  const { largo, envergadura, altura, motorPos } = dim;
  const fuseR = 0.22 * altura;
  const tailFinH = Math.max(altura - fuseR, altura * 0.3);
  const engineR = 0.09 * altura;
  const engineLen = 0.22 * largo;
  const minGrosor = 0.015 * altura; // piso de espesor para que ninguna pieza quede demasiado fina para imprimir

  let parts = [];
  parts.push(...fuselage(largo, fuseR));

  // Ala: trapezoidal (más angosta y delgada hacia la punta) con barrido hacia atrás.
  const alaCx = 0.42 * largo;
  const alaRootChord = 0.20 * largo, alaTipChord = 0.08 * largo;
  const alaRootThick = Math.max(0.05 * altura, minGrosor);
  const alaTipThick = Math.max(0.02 * altura, minGrosor);
  const alaSweep = 0.05 * largo;
  parts.push(...frustumY(alaCx, fuseR, envergadura / 2, alaRootChord, alaRootThick, alaTipChord, alaTipThick, alaSweep));
  parts.push(...frustumY(alaCx, -fuseR, -envergadura / 2, alaRootChord, alaRootThick, alaTipChord, alaTipThick, alaSweep));

  // Deriva (cola vertical): más ancha en la base, angosta arriba.
  const derivaCx = 0.90 * largo;
  parts.push(...frustumZ(
    derivaCx, fuseR, fuseR + tailFinH,
    0.08 * largo, Math.max(0.025 * largo, minGrosor),
    0.03 * largo, Math.max(0.015 * largo, minGrosor),
    0.02 * largo
  ));

  // Estabilizador horizontal: misma lógica que el ala, a menor escala.
  const estabCx = 0.93 * largo;
  const estabRootThick = Math.max(0.03 * altura, minGrosor);
  const estabTipThick = Math.max(0.015 * altura, minGrosor);
  parts.push(...frustumY(estabCx, fuseR * 0.6, fuseR * 0.6 + (0.35 * envergadura) / 2, 0.07 * largo, estabRootThick, 0.03 * largo, estabTipThick, 0.015 * largo));
  parts.push(...frustumY(estabCx, -fuseR * 0.6, -(fuseR * 0.6 + (0.35 * envergadura) / 2), 0.07 * largo, estabRootThick, 0.03 * largo, estabTipThick, 0.015 * largo));

  function pilonCola(ex, ey) {
    // Conecta el motor de cola al fuselaje — antes quedaba flotando.
    parts.push(...box(ex, ey / 2, 0, engineLen * 0.5, ey, engineR * 0.6));
  }
  function pilonAla(ex, ey, ez) {
    // Conecta el motor sobre-ala al ala — antes quedaba flotando.
    parts.push(...box(ex, ey, ez / 2, engineLen * 0.4, engineR * 0.8, ez));
  }

  if (motorPos === "cola") {
    const ey = fuseR + engineR * 1.3;
    parts.push(...cylinderX(0.72 * largo, ey, 0, engineLen, engineR));
    parts.push(...cylinderX(0.72 * largo, -ey, 0, engineLen, engineR));
    pilonCola(0.72 * largo, ey);
    pilonCola(0.72 * largo, -ey);
  } else if (motorPos === "sobre_ala") {
    const ey = envergadura * 0.28;
    const ez = 0.04 * altura + engineR + 0.02 * altura;
    parts.push(...cylinderX(0.40 * largo, ey, ez, engineLen, engineR));
    parts.push(...cylinderX(0.40 * largo, -ey, ez, engineLen, engineR));
    pilonAla(0.40 * largo, ey, ez);
    pilonAla(0.40 * largo, -ey, ez);
  } else if (motorPos === "trijet") {
    const ey = fuseR + engineR * 1.3;
    parts.push(...cylinderX(0.72 * largo, ey, 0, engineLen, engineR));
    parts.push(...cylinderX(0.72 * largo, -ey, 0, engineLen, engineR));
    pilonCola(0.72 * largo, ey);
    pilonCola(0.72 * largo, -ey);
    // Tercer motor centrado en la base de la deriva (configuración S-duct clásica).
    parts.push(...cylinderX(0.86 * largo, 0, fuseR + engineR * 0.9, engineLen * 0.85, engineR * 0.95));
  }
  return parts;
}

function trianglesToSTL(name, tris) {
  let out = `solid ${name}\n`;
  for (const [a, b, c] of tris) {
    out += `facet normal 0 0 0\nouter loop\n`;
    out += `vertex ${a[0]} ${a[1]} ${a[2]}\n`;
    out += `vertex ${b[0]} ${b[1]} ${b[2]}\n`;
    out += `vertex ${c[0]} ${c[1]} ${c[2]}\n`;
    out += `endloop\nendfacet\n`;
  }
  out += `endsolid ${name}\n`;
  return out;
}

function slug(nombre) {
  return nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const jets = JSON.parse(fs.readFileSync(path.join(__dirname, "jets_catalog.json"), "utf8"));

for (const jet of jets) {
  const dim = {
    largo: jet.largo_m,
    envergadura: jet.envergadura_m,
    altura: jet.altura_m,
    motorPos: jet.posicion_motores,
  };
  const tris = buildJet(dim);
  const stl = trianglesToSTL(jet.nombre, tris);
  const filename = `${String(jet.id).padStart(2, "0")}-${slug(jet.nombre)}.stl`;
  fs.writeFileSync(path.join(OUT_DIR, filename), stl);
  console.log(`${jet.nombre.padEnd(20)} (${jet.categoria.padEnd(20)} · ${jet.posicion_motores.padEnd(9)}) -> stl/${filename} (${tris.length} triángulos)`);
}
console.log(`\n${jets.length} archivos STL generados en stl/`);
