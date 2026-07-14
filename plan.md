# Plan: Elige e Imprime tu Jet — Fase 1
Fecha: 2026-07-13

Basado en `spec.md`. Este documento sí incluye decisiones técnicas — el spec no las tenía a propósito.

## Decisiones técnicas

- **Sin backend.** Todo el cálculo (matching, distancia a ciudades) es aritmética simple sobre 12 registros — no hay razón para levantar un servidor. La app es un sitio estático: `index.html` + `app.js` + `style.css`, que lee `jets_catalog.json` con `fetch()`. Corre abriendo el archivo o con cualquier hosting estático.
- **STL pre-generados, no generados en vivo.** El catálogo es fijo (12 jets, no cambian). En vez de portar la lógica de geometría de `Outputs/generar_experimento.js` a JavaScript de navegador, se corren los 4 arquetipos una sola vez con Node (offline) y se generan los 12 archivos `.stl` como archivos estáticos. La app solo ofrece el link de descarga del archivo ya hecho. Esto evita meter generación 3D en tiempo real al navegador, que no aporta nada ya que no hay parámetros libres del usuario que afecten la geometría (el usuario elige un jet existente, no diseña uno).
- **Motor de matching:** función de "distancia" combinando los 3 parámetros:
  - *Pasajeros*: 0 si el valor pedido cae dentro de `[capacidad_min, capacidad_max]` del jet; si no, la distancia al límite más cercano.
  - *Tamaño*: 0 si coincide la `categoria`; si no, penalización según qué tan lejos está en el orden Ligero < Super mediano < Grande < Ultra largo alcance.
  - *Autonomía*: 0 si `alcance_km` del jet ≥ lo pedido (le sobra autonomía, no es problema); si no alcanza, penalización proporcional a cuánto le falta.
  - Score final = suma ponderada de las 3 distancias (mismo peso para las 3 al no haber razón para priorizar una). Se ordena ascendente y se toman los 3 primeros.
  - "Mal match" (dispara el aviso del spec) = cuando el score del #1 supera un umbral fijo a definir empíricamente probando con los 12 jets reales.
- **Ciudad más lejana alcanzable:** se reutiliza tal cual la función de distancia geodésica (haversine) ya escrita y validada en el experimento del mapa — se porta a `app.js` junto con la lista fija de 10 ciudades con sus coordenadas.

## Estructura de archivos

```
Proyecto Jets/
├── jets_catalog.json        (ya existe)
├── index.html                (nuevo)
├── style.css                 (nuevo)
├── app.js                    (nuevo — matching, ciudad alcanzable, render)
├── stl/                      (nuevo — 12 archivos .stl pre-generados)
└── Outputs/                  (experimentos ya hechos, se reutiliza su lógica, no se tocan)
```

## Tareas, en orden

1. **Generar los 12 STL definitivos.** Extender `Outputs/generar_experimento.js` para construir los 4 arquetipos (hoy solo existe "Ligero") y correrlo sobre los 12 jets de `jets_catalog.json`, guardando el resultado en `stl/<id>-<nombre>.stl`.
2. **Función de matching** en `app.js`: implementa el score de la sección anterior, recibe los 3 parámetros del formulario y devuelve el top-3 ordenado + bandera de "mal match".
3. **Función de ciudad alcanzable** en `app.js`: porta la lista de 10 ciudades + haversine desde el experimento del mapa, recibe `alcance_km` y devuelve la ciudad más lejana alcanzable.
4. **Formulario** en `index.html`: 3 controles (pasajeros 5-19, tamaño de 4 opciones, autonomía en horas → se convierte a km con `velocidad_crucero_kmh` promedio o fija).
5. **Vista de resultados (top-3):** tarjetas con nombre, categoría y specs clave de las 3 opciones, más el aviso de "mal match" cuando aplique.
6. **Vista de reporte:** al elegir una tarjeta, muestra specs completas + ciudad alcanzable + botón de descarga apuntando al `.stl` correspondiente en `stl/`.
7. **Estilos** (`style.css`): lo mínimo para que se vea presentable — esto es explícitamente lo único que el spec permite dejar sin pulir en V2.

## Verificación

Antes de dar por terminada la Fase 1, probar el recorrido completo con al menos 3 combinaciones reales de entrada:
- Una que dé un match claro (ej. 9 pasajeros, Super mediano, 5000 km) y confirmar que el top-3 tiene sentido.
- Una que dispare el aviso de "mal match" (ej. 19 pasajeros, Ligero, 12000 km) y confirmar que el aviso aparece sin bloquear el resultado.
- Confirmar que el STL descargado de al menos 2 jets de categorías distintas abre correctamente en un visor 3D.
