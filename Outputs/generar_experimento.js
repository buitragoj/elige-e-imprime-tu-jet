// Experimento de validación: arquetipo "Ligero" escalado a 3 jets reales,
// probando si mover los motores (cola vs sobre_ala) se nota visualmente.
const fs = require("fs");
const path = require("path");

const OUT_DIR = __dirname;

// ---------- Geometría 3D (para STL) ----------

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

function cylinderX(cx, cy, cz, length, radius, segments = 12) {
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

function fuselage(length, maxRadius, cy = 0, cz = 0, segments = 12) {
  const xFracs = [0, 0.06, 0.15, 0.75, 0.9, 1.0];
  const rFracs = [0, 0.55, 1.0, 1.0, 0.45, 0];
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

  let parts = [];
  parts.push(...fuselage(largo, fuseR));
  parts.push(...box(0.42 * largo, 0, 0, 0.18 * largo, envergadura, 0.04 * altura)); // ala
  parts.push(...box(0.90 * largo, 0, fuseR + tailFinH / 2, 0.06 * largo, 0.03 * largo, tailFinH)); // deriva
  parts.push(...box(0.93 * largo, 0, fuseR * 0.7, 0.05 * largo, 0.35 * envergadura, 0.02 * altura)); // estabilizador

  if (motorPos === "cola") {
    const ey = fuseR + engineR * 1.3;
    parts.push(...cylinderX(0.72 * largo, ey, 0, engineLen, engineR));
    parts.push(...cylinderX(0.72 * largo, -ey, 0, engineLen, engineR));
  } else if (motorPos === "sobre_ala") {
    const ey = envergadura * 0.28;
    const ez = 0.04 * altura + engineR + 0.02 * altura;
    parts.push(...cylinderX(0.40 * largo, ey, ez, engineLen, engineR));
    parts.push(...cylinderX(0.40 * largo, -ey, ez, engineLen, engineR));
  }
  return parts;
}

function trianglesToSTL(name, tris) {
  let out = `solid ${name}\n`;
  for (const [a, b, c] of tris) {
    const ux = b[1] - a[1], uy = b[2] - a[2];
    out += `facet normal 0 0 0\nouter loop\n`;
    out += `vertex ${a[0]} ${a[1]} ${a[2]}\n`;
    out += `vertex ${b[0]} ${b[1]} ${b[2]}\n`;
    out += `vertex ${c[0]} ${c[1]} ${c[2]}\n`;
    out += `endloop\nendfacet\n`;
  }
  out += `endsolid ${name}\n`;
  return out;
}

// ---------- Vista esquemática 2D (SVG) ----------

function schematic(dim) {
  const { largo, envergadura, altura, motorPos } = dim;
  const fuseR = 0.22 * altura;
  const tailFinH = Math.max(altura - fuseR, altura * 0.3);
  const engineR = 0.09 * altura;
  const engineLen = 0.22 * largo;
  let engineX, engineYAbs, engineZ;
  if (motorPos === "cola") {
    engineX = 0.72 * largo; engineYAbs = fuseR + engineR * 1.3; engineZ = 0;
  } else {
    engineX = 0.40 * largo; engineYAbs = envergadura * 0.28; engineZ = 0.04 * altura + engineR + 0.02 * altura;
  }
  return { largo, envergadura, altura, fuseR, tailFinH, engineR, engineLen, engineX, engineYAbs, engineZ, motorPos };
}

function svgFor(dim, label, scale) {
  const s = schematic(dim);
  const px = (m) => m * scale;
  const W = px(dim.largo) + 40, topH = px(dim.envergadura) + 40, sideH = px(dim.altura * 1.6) + 40;
  const midTop = topH / 2, baseSide = sideH - 20;

  const top = `
    <g transform="translate(20, ${midTop})">
      <ellipse cx="${px(s.largo)/2}" cy="0" rx="${px(s.largo)/2}" ry="${px(s.fuseR)}" fill="#889" />
      <rect x="${px(0.42*s.largo - 0.09*s.largo)}" y="${-px(s.envergadura)/2}" width="${px(0.18*s.largo)}" height="${px(s.envergadura)}" fill="#6a8" opacity="0.7"/>
      <rect x="${px(0.87*s.largo)}" y="${-px(0.35*s.envergadura)/2}" width="${px(0.06*s.largo)}" height="${px(0.35*s.envergadura)}" fill="#999"/>
      <circle cx="${px(s.engineX)}" cy="${px(s.engineYAbs)}" r="${px(s.engineR)}" fill="#c33"/>
      <circle cx="${px(s.engineX)}" cy="${-px(s.engineYAbs)}" r="${px(s.engineR)}" fill="#c33"/>
    </g>`;

  const side = `
    <g transform="translate(20, ${baseSide})">
      <ellipse cx="${px(s.largo)/2}" cy="${-px(s.fuseR)}" rx="${px(s.largo)/2}" ry="${px(s.fuseR)}" fill="#889"/>
      <rect x="${px(0.42*s.largo - 0.09*s.largo)}" y="${-px(s.fuseR) - px(0.02*s.altura)}" width="${px(0.18*s.largo)}" height="${px(0.04*s.altura)}" fill="#6a8" opacity="0.7"/>
      <rect x="${px(0.87*s.largo)}" y="${-px(s.fuseR) - px(s.tailFinH)}" width="${px(0.06*s.largo)}" height="${px(s.tailFinH)}" fill="#999"/>
      <circle cx="${px(s.engineX)}" cy="${-px(s.engineZ) - px(s.fuseR)}" r="${px(s.engineR)}" fill="#c33"/>
    </g>`;

  return `
  <div style="display:inline-block;text-align:center;margin:10px;font-family:sans-serif;">
    <div style="font-weight:bold;margin-bottom:4px;">${label}</div>
    <svg width="${W}" height="${topH}" style="background:#f4f4f4;border:1px solid #ccc;">${top}</svg><br/>
    <svg width="${W}" height="${sideH}" style="background:#eef;border:1px solid #ccc;">${side}</svg>
    <div style="font-size:12px;color:#555;margin-top:4px;">motores: ${dim.motorPos}</div>
  </div>`;
}

// ---------- Jets del experimento ----------

const jets = [
  { nombre: "Phenom_300E", largo: 15.9, envergadura: 16.92, altura: 4.95, motorPos: "cola" },
  { nombre: "PC-24", largo: 17.26, envergadura: 16.87, altura: 5.55, motorPos: "cola" },
  { nombre: "HondaJet_Elite_S", largo: 12.99, envergadura: 12.12, altura: 4.05, motorPos: "sobre_ala" },
];

let svgBlocks = "";
for (const jet of jets) {
  const tris = buildJet(jet);
  const stl = trianglesToSTL(jet.nombre, tris);
  fs.writeFileSync(path.join(OUT_DIR, `${jet.nombre}.stl`), stl);
  svgBlocks += svgFor(jet, jet.nombre, 12);
  console.log(`${jet.nombre}: ${tris.length} triángulos -> ${jet.nombre}.stl`);
}

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Comparación Ligero</title></head>
<body style="background:#fff;padding:20px;">
<h2 style="font-family:sans-serif;">Arquetipo Ligero escalado — vista superior y lateral</h2>
${svgBlocks}
</body></html>`;
fs.writeFileSync(path.join(OUT_DIR, "comparacion.html"), html);
console.log("Comparación visual -> comparacion.html");
