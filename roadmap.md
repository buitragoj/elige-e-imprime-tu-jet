# Roadmap: Elige e Imprime tu Jet
Fecha: 2026-07-13

## La idea en una frase
Un quiz/experiencia de portfolio, para público colombiano, que recomienda un jet privado según pasajeros, tamaño y autonomía deseada, y entrega un reporte con la ciudad más lejana alcanzable desde Bogotá más un archivo STL imprimible del jet elegido.

## La acción core
No es una sola pantalla ni una sola pieza: el usuario definió la acción core como **el recorrido completo** — formulario → recomendación → reporte con ciudad alcanzable → descarga del STL. Ninguna pieza suelta representa el producto; recortar cualquiera de las tres rompe la experiencia. Por eso la Fase 1 incluye las tres, pero en su versión más simple posible de cada una — no se recorta el recorrido, se recorta el pulido dentro de cada paso.

## Fase 1 — Lanzamiento
| # | Feature | Por qué va primero | Depende de |
|---|---------|--------------------|------------|
| 1 | Formulario + matching (pasajeros, tamaño, autonomía → top-3 de los 12 jets) | Es el punto de entrada de todo lo demás; sin esto no hay "jet elegido" sobre el cual generar reporte ni STL. Lógica simple sobre datos ya existentes en `jets_catalog.json`. | — |
| 2 | Reporte del jet ganador, con ciudad más lejana alcanzable desde Bogotá | Ya validado técnicamente (cálculo geodésico probado contra distancias reales, <1% de error) — es plug-and-play sobre el resultado del matching, no hay riesgo técnico pendiente. | #1 |
| 3 | Generación y descarga del STL del jet ganador (arquetipo por categoría + motores reales) | Ya validado con el experimento del HondaJet — falta solamente construir los 4 arquetipos completos (Ligero ya existe) y conectarlos al resultado del matching. | #1 |

No hay una 4ª feature en esta fase a propósito: dijiste que es un proyecto rápido (días), y agregar cualquier cosa más retrasa el primer recorrido completo funcionando, que es justo lo que definiste como la acción core.

## Fase 2 — Mejora
- Completar los arquetipos 3D de las 3 categorías restantes (Super mediano, Grande, Ultra largo alcance) — hoy solo "Ligero" está construido y probado.
- Pulir visualmente el formulario y el reporte (la Fase 1 prioriza que funcione end-to-end, no que se vea terminado).
- Vista previa 3D embebida en la propia página antes de descargar el STL, en vez de abrir el archivo en un programa aparte.

## Backlog
- Transparencia del match (mostrar el score/razón de por qué se eligieron esos 3 jets) — se descartó antes por no encajar con el tono de "quiz mágico".
- Placa/base personalizada grabada en la impresión 3D (nombre, ruta alcanzable, etc.) — se descartó por alcance, no por mala idea.
- Costo estimado de vuelo por categoría — quedó fuera para no contradecir que el precio no importa en el matching.
- Rasgos adicionales del 3D (winglets, tipo de cola) — se investigaron y se descartaron: no diferencian a los 12 jets.
- Ampliar el catálogo más allá de 12 jets.

*(Origen fijo en Bogotá no está en este backlog: fue decisión permanente, no algo pendiente de reconsiderar.)*

## Siguiente paso
Convertir la Fase 1 en spec con `/crear-specs`, usando este roadmap como contexto.
