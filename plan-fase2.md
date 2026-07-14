# Plan: Elige e Imprime tu Jet — Fase 2
Fecha: 2026-07-13

Basado en `spec-fase2.md`.

## Decisiones técnicas

- **Librería del visor: three.js.** Es la opción estándar para renderizar WebGL + cargar `.stl` (`STLLoader`) + rotar con mouse (`OrbitControls`) sin reinventar nada. Evalué escribir un rasterizador propio (como hicimos para las vistas esquemáticas del experimento), pero rotar en 3D real con mouse ya no es un "dibujo", es un motor de render — ahí sí conviene una librería madura en vez de mantenerla nosotros.
- **Vendorizada localmente, no por CDN.** Igual que el resto del proyecto (sin APIs externas en tiempo de uso — spec.md y spec-fase2.md), se descarga three.js una sola vez y se guarda en `vendor/three/` como archivos locales. La app sigue funcionando sin internet una vez construida.
- **Un visor, reinicializado por jet.** No se mantienen 12 escenas en memoria — al elegir un jet en `renderReporte()`, se limpia el visor anterior (si existe) y se crea uno nuevo cargando el `.stl` correspondiente. Es más simple que tratar de reutilizar/actualizar una escena existente, y con 12 jets fijos el costo de reinicializar es insignificante.
- **Encuadre automático de cámara.** Los 12 jets van de 12.99 m (HondaJet) a 33.8 m (Global 7500) de largo — una cámara fija se vería mal en los extremos. Al cargar cada modelo, se calcula su bounding box y se ajusta la distancia de la cámara proporcionalmente, para que cualquier jet quede encuadrado igual de bien.
- **Detección de WebGL antes de inicializar.** Se intenta crear un contexto WebGL de prueba; si falla, se muestra el mensaje de error del spec y no se monta el visor — pero el botón de descarga del STL sigue intacto (el spec exige que el visor nunca bloquee la función principal).

## Estructura de archivos

```
Proyecto Jets/
├── vendor/three/              (nuevo — three.js + STLLoader + OrbitControls, vendorizados)
├── viewer.js                  (nuevo — inicialización del visor, encuadre, limpieza)
├── app.js                     (se modifica: renderReporte() llama al visor)
├── index.html                 (se modifica: agrega <canvas>/contenedor del visor + <script type="module">)
└── style.css                  (se modifica: pulido visual + estilos del contenedor del visor)
```

## Tareas, en orden

1. **Vendorizar three.js.** Descargar `three.module.js`, `STLLoader.js` y `OrbitControls.js` (misma versión, compatibles entre sí) a `vendor/three/`.
2. **Detección de WebGL** en `viewer.js`: función que intenta crear un contexto WebGL en un canvas de prueba y devuelve true/false.
3. **Construir `viewer.js`:** función `mostrarVisor(rutaStl, contenedorDOM)` que crea escena, cámara, luces, `OrbitControls`, carga el STL con `STLLoader`, calcula su bounding box para encuadrar la cámara, y arranca el loop de render. Debe poder llamarse de nuevo con otro STL, limpiando la instancia anterior.
4. **Estado de carga:** mostrar "Cargando modelo 3D…" en el contenedor mientras `STLLoader` resuelve, reemplazado por el canvas cuando el modelo está listo.
5. **Integrar en `index.html`:** agregar el contenedor del visor dentro de `#report-section`, antes o junto al botón de descarga.
6. **Conectar en `app.js`:** `renderReporte(jet)` llama a `mostrarVisor()` con la ruta del STL de ese jet (ya calculada por `slugArchivo()`), en vez de (o además de) solo poner el link de descarga.
7. **Pulido visual** en `style.css`: revisar tipografía (tamaños, jerarquía entre título/specs/texto), espaciados entre secciones, y estados hover/focus que hoy son mínimos.

## Verificación

- Probar el visor con dos jets de tamaño muy distinto — HondaJet Elite S (12.99 m) y Global 7500 (33.8 m) — y confirmar que ambos quedan bien encuadrados, ninguno se ve diminuto ni cortado.
- Rotar ambos modelos con el mouse y confirmar que `OrbitControls` responde bien.
- Elegir un jet, luego otro sin recargar la página, y confirmar que el visor anterior se limpia correctamente (sin memory leaks visibles ni dos escenas superpuestas).
- Confirmar que el botón de descarga del STL sigue funcionando igual que en la Fase 1, con y sin el visor cargado.
