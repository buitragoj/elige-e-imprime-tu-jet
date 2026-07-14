// Genera fonts.css con las tipografías embebidas como base64 (@font-face),
// para que la app funcione sin depender de Google Fonts en tiempo de uso.
const fs = require("fs");
const path = require("path");

const specs = [
  { family: "Oswald", weight: 500, file: "Oswald-500.woff2" },
  { family: "Oswald", weight: 700, file: "Oswald-700.woff2" },
  { family: "IBM Plex Sans", weight: 400, file: "IBMPlexSans-400.woff2" },
  { family: "IBM Plex Sans", weight: 600, file: "IBMPlexSans-600.woff2" },
  { family: "IBM Plex Mono", weight: 400, file: "IBMPlexMono-400.woff2" },
  { family: "IBM Plex Mono", weight: 500, file: "IBMPlexMono-500.woff2" },
];

let css = "/* Tipografías embebidas (base64) — sin dependencia de Google Fonts en tiempo de uso. */\n";
for (const s of specs) {
  const b64 = fs.readFileSync(path.join(__dirname, s.file)).toString("base64");
  css += `@font-face {\n  font-family: '${s.family}';\n  font-style: normal;\n  font-weight: ${s.weight};\n  font-display: swap;\n  src: url(data:font/woff2;base64,${b64}) format('woff2');\n}\n`;
}
fs.writeFileSync(path.join(__dirname, "..", "fonts.css"), css);
console.log("fonts.css generado, tamaño:", fs.statSync(path.join(__dirname, "..", "fonts.css")).size, "bytes");
