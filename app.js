// Elige e Imprime tu Jet — lógica de matching, ciudad alcanzable y render.
// Todo corre en el navegador, sin backend ni APIs externas (spec.md).
import { mostrarVisor } from "./viewer.js";

const CATEGORIAS = ["Ligero", "Super mediano", "Grande", "Ultra largo alcance"];
const MAX_PASAJEROS_DIST = 14; // rango total soportado: 19 - 5
const MAX_CATEGORIA_DIST = CATEGORIAS.length - 1;

// Umbral de "mal match" fijado empíricamente (ver plan.md): con el catálogo real,
// pedidos razonables puntúan entre 0 y ~0.15; pedidos contradictorios (ej. 19
// pasajeros en un jet Ligero con mucha autonomía) puntúan 0.5 o más.
const UMBRAL_MAL_MATCH = 0.4;

// Ciudades de referencia con coordenadas fijas — sin geocoding, sin API (spec.md).
const BOGOTA = { lat: 4.7016, lon: -74.1469 };
const CIUDADES = [
  { nombre: "Miami", lat: 25.7959, lon: -80.2870 },
  { nombre: "Nueva York", lat: 40.6413, lon: -73.7781 },
  { nombre: "Buenos Aires", lat: -34.8222, lon: -58.5358 },
  { nombre: "Los Ángeles", lat: 33.9416, lon: -118.4085 },
  { nombre: "Madrid", lat: 40.4936, lon: -3.5668 },
  { nombre: "Londres", lat: 51.4700, lon: -0.4543 },
  { nombre: "París", lat: 49.0097, lon: 2.5479 },
  { nombre: "Dubái", lat: 25.2532, lon: 55.3657 },
  { nombre: "Tokio", lat: 35.5494, lon: 139.7798 },
  { nombre: "Sídney", lat: -33.9399, lon: 151.1753 },
].sort((a, b) => haversine(BOGOTA, a) - haversine(BOGOTA, b));

function haversine(p1, p2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(p2.lat - p1.lat), dLon = toRad(p2.lon - p1.lon);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function ciudadMasLejana(alcanceKm) {
  let mejor = null;
  for (const c of CIUDADES) {
    const d = haversine(BOGOTA, c);
    if (d <= alcanceKm) mejor = { ...c, distancia_km: Math.round(d) };
  }
  return mejor; // null si ni la más cercana (Miami) entra en el alcance
}

let CATALOGO = [];
let VELOCIDAD_PROMEDIO = 0;
let MAX_ALCANCE = 0;

async function cargarCatalogo() {
  const res = await fetch("jets_catalog.json");
  CATALOGO = await res.json();
  VELOCIDAD_PROMEDIO = CATALOGO.reduce((s, j) => s + j.velocidad_crucero_kmh, 0) / CATALOGO.length;
  MAX_ALCANCE = Math.max(...CATALOGO.map((j) => j.alcance_km));
}

function score(input, jet) {
  const dPax = input.pasajeros < jet.capacidad_min ? jet.capacidad_min - input.pasajeros
    : input.pasajeros > jet.capacidad_max ? input.pasajeros - jet.capacidad_max : 0;
  const dCat = Math.abs(CATEGORIAS.indexOf(input.tamano) - CATEGORIAS.indexOf(jet.categoria));
  const kmDeseados = input.horas * VELOCIDAD_PROMEDIO;
  const dAutonomia = Math.max(0, kmDeseados - jet.alcance_km);
  return (dPax / MAX_PASAJEROS_DIST) + (dCat / MAX_CATEGORIA_DIST) + (dAutonomia / MAX_ALCANCE);
}

function topMatches(input) {
  return CATALOGO
    .map((jet) => ({ jet, s: score(input, jet) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, 3);
}

function horasAutonomia(jet) {
  return jet.alcance_km / jet.velocidad_crucero_kmh;
}

// El STL se genera con las medidas reales del jet en metros como valor numérico
// (ej. 33.8 para el Global 7500) — pero los slicers interpretan esos números
// como milímetros. Sin escalar, el modelo imprimiría a tamaño llavero (pocos cm).
const TARGET_MM = 200; // lado más largo objetivo para un modelo de exhibición: 20 cm

function fichaImpresion(jet) {
  const maxDimMm = Math.max(jet.largo_m, jet.envergadura_m);
  const escala = TARGET_MM / maxDimMm;
  const cm = (valorMm) => ((valorMm * escala) / 10).toFixed(1);
  return {
    escala,
    tamañoSinEscalarCm: (maxDimMm / 10).toFixed(1),
    largoCm: cm(jet.largo_m),
    envergaduraCm: cm(jet.envergadura_m),
    alturaCm: cm(jet.altura_m),
  };
}

function slugArchivo(jet) {
  const slug = jet.nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `stl/${String(jet.id).padStart(2, "0")}-${slug}.stl`;
}

// ---------- Render ----------

const form = document.getElementById("jet-form");
const resultsSection = document.getElementById("results-section");
const reportSection = document.getElementById("report-section");
const warningBanner = document.getElementById("warning-banner");
const resultsCards = document.getElementById("results-cards");
const reportTitle = document.getElementById("report-title");
const reportBody = document.getElementById("report-body");

function renderResultados(matches) {
  resultsSection.classList.remove("hidden");
  reportSection.classList.add("hidden");

  const peor = matches[0].s;
  if (peor > UMBRAL_MAL_MATCH) {
    warningBanner.textContent = "Ninguno cumple exactamente lo que buscás — estas son las opciones más cercanas.";
    warningBanner.classList.remove("hidden");
  } else {
    warningBanner.classList.add("hidden");
  }

  resultsCards.innerHTML = "";
  matches.forEach(({ jet }, i) => {
    const card = document.createElement("div");
    card.className = "jet-card";
    card.innerHTML = `
      <h3>#${i + 1} ${jet.nombre}</h3>
      <p class="categoria">${jet.categoria} · ${jet.fabricante}</p>
      <ul>
        <li>${jet.capacidad_min}–${jet.capacidad_max} pasajeros</li>
        <li>${jet.alcance_km.toLocaleString("es-CO")} km de alcance (~${horasAutonomia(jet).toFixed(1)} h sin escalas)</li>
        <li>${jet.velocidad_crucero_kmh} km/h de crucero</li>
      </ul>
      <button type="button" data-id="${jet.id}">Ver reporte</button>
    `;
    card.querySelector("button").addEventListener("click", () => renderReporte(jet));
    resultsCards.appendChild(card);
  });
}

function renderReporte(jet) {
  reportSection.classList.remove("hidden");
  reportTitle.textContent = jet.nombre;

  const destino = ciudadMasLejana(jet.alcance_km);
  const destinoTexto = destino
    ? `Desde Bogotá, este jet te lleva sin escalas hasta <b>${destino.nombre}</b> (${destino.distancia_km.toLocaleString("es-CO")} km).`
    : `Este jet no alcanza ninguna de nuestras ciudades de referencia sin escalas desde Bogotá.`;
  const ficha = fichaImpresion(jet);

  reportBody.innerHTML = `
    <table class="specs">
      <tr><td>Fabricante</td><td>${jet.fabricante}</td></tr>
      <tr><td>Categoría</td><td>${jet.categoria}</td></tr>
      <tr><td>Capacidad</td><td>${jet.capacidad_min}–${jet.capacidad_max} pasajeros</td></tr>
      <tr><td>Alcance</td><td>${jet.alcance_km.toLocaleString("es-CO")} km (~${horasAutonomia(jet).toFixed(1)} h sin escalas)</td></tr>
      <tr><td>Velocidad de crucero</td><td>${jet.velocidad_crucero_kmh} km/h</td></tr>
      <tr><td>Motores</td><td>${jet.num_motores} (${jet.posicion_motores.replace("_", " ")})</td></tr>
      <tr><td>En servicio desde</td><td>${jet.año_entrada_servicio}</td></tr>
    </table>
    <p class="destino">${destinoTexto}</p>

    <h3 class="ficha-titulo">Ficha de impresión 3D</h3>
    <table class="specs ficha">
      <tr><td>Tamaño sin escalar</td><td>~${ficha.tamañoSinEscalarCm} cm (tamaño llavero — el archivo usa metros reales, el slicer los lee como mm)</td></tr>
      <tr><td>Escala recomendada</td><td>${ficha.escala.toFixed(1)}× en tu software de impresión</td></tr>
      <tr><td>Medidas ya escaladas</td><td>${ficha.largoCm} × ${ficha.envergaduraCm} × ${ficha.alturaCm} cm (largo × envergadura × alto)</td></tr>
      <tr><td>Material sugerido</td><td>PLA</td></tr>
      <tr><td>Soportes</td><td>Sí, debajo de alas y motores</td></tr>
      <tr><td>Relleno sugerido</td><td>15%</td></tr>
      <tr><td>Orientación</td><td>Apoyado sobre el fuselaje (panza hacia la base de impresión)</td></tr>
    </table>

    <a class="descarga" href="${slugArchivo(jet)}" download>Descargar modelo 3D (.stl)</a>
  `;
  reportSection.scrollIntoView({ behavior: "smooth" });
  mostrarVisor(slugArchivo(jet), document.getElementById("visor-3d"), jet.altura_m);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = {
    pasajeros: Number(document.getElementById("pasajeros").value),
    tamano: document.getElementById("tamano").value,
    horas: Number(document.getElementById("horas").value),
  };
  const matches = topMatches(input);
  renderResultados(matches);
  resultsSection.scrollIntoView({ behavior: "smooth" });
});

cargarCatalogo();
