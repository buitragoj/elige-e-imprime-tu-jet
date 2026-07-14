# Spec: Elige e Imprime tu Jet — Fase 1
Fecha: 2026-07-13

## Overview
Elige e Imprime tu Jet es una app tipo quiz/experiencia (no una herramienta de compra real), pensada como proyecto de portfolio para un público colombiano. El usuario describe sus necesidades de viaje (pasajeros, tamaño de aeronave, autonomía deseada) y la app le recomienda un jet privado real de un catálogo de 12, le muestra hasta dónde podría volar sin escalas desde Bogotá, y le entrega un archivo 3D imprimible de ese jet como souvenir.

## Usuarios objetivo
Público colombiano que quiere una experiencia lúdica de "qué jet me representa", no compradores ni operadores reales de aviación. Hoy no existe una forma divertida y rápida de explorar/comparar jets privados según necesidades de viaje propias — esta app llena ese hueco como pieza de entretenimiento/portfolio, no como herramienta de decisión de compra.

## Alcance

### La v1 SÍ hace
1. **Formulario de 3 parámetros:** pasajeros (entero de 5 a 19), tamaño (Ligero / Super mediano / Grande / Ultra largo alcance) y autonomía deseada (horas de vuelo, convertidas a km).
2. **Matching:** calcula qué tan cerca está cada uno de los 12 jets del catálogo de lo pedido, y devuelve las 3 opciones más cercanas.
3. **Selección:** el usuario elige 1 de las 3 opciones para continuar.
4. **Reporte del jet elegido:** specs reales (capacidad, alcance, velocidad, categoría) más la ciudad más lejana que puede alcanzar sin escalas desde Bogotá (calculada contra una lista fija de 10 ciudades de referencia, sin mapas ni APIs externas).
5. **Descarga del STL:** archivo 3D imprimible del jet elegido, construido a partir del arquetipo de su categoría escalado a sus dimensiones reales, con los motores en la posición correcta (cola / sobre ala / trijet, según corresponda).

### La v1 NO hace
- No calcula ni muestra precios de ningún jet.
- No permite elegir otra ciudad de origen distinta a Bogotá (decisión permanente, no solo de esta versión).
- No expone el "por qué" del matching (sin score visible ni gráfico de comparación) — el resultado se presenta como recomendación directa, no como análisis transparente.
- No tiene mapa visual de alcance — se reemplazó por el texto de la ciudad más lejana alcanzable.
- No modela winglets ni tipo de cola en el 3D (se investigó y se descartó: no diferencian entre los 12 jets).
- No graba una placa personalizada en el STL.
- No calcula costo estimado de vuelo.
- No permite editar ni ampliar el catálogo desde la interfaz — los 12 jets están fijos en `jets_catalog.json`.

## Comportamiento esperado
1. El usuario entra a la app y ve el formulario con los 3 controles (pasajeros, tamaño, autonomía).
2. Al enviar, el sistema calcula la cercanía de cada uno de los 12 jets a lo pedido y muestra las 3 opciones más cercanas, con nombre, categoría y specs clave.
3. Si ninguna de las 3 es un buen match (la distancia entre lo pedido y lo ofrecido es grande), se muestra un aviso claro: "Ninguno cumple exactamente lo que buscás — estas son las opciones más cercanas". El top-3 se sigue mostrando igual, el aviso es informativo, no bloqueante.
4. El usuario hace clic en una de las 3 opciones.
5. La app genera el reporte de ese jet: specs completas + la ciudad más lejana alcanzable sin escalas desde Bogotá.
6. El usuario descarga el archivo STL de ese jet, listo para abrir en un visor 3D o enviar a una impresora.

## Errores y seguridad
- El formulario no se puede enviar si falta alguno de los 3 parámetros (validación simple de campos completos).
- No se recolectan datos personales ni hay cuentas de usuario, así que no hay información sensible que proteger.
- Todo el cálculo (matching, distancia geodésica, generación del STL) ocurre localmente sobre el catálogo JSON — no hay llamadas a APIs externas ni dependencia de conectividad en tiempo de uso, por lo que no hay errores de red que manejar.
- El caso de "sin buen match" está cubierto arriba: se informa, no se bloquea.

## Éxito
Que el recorrido completo funcione de principio a fin (formulario → top-3 → selección → reporte → descarga del STL) y se vea presentable. El criterio de éxito de esta fase no es que terceros lo usen o den feedback — es tener una demo funcional y mostrable de portfolio en pocos días.

## V2 (opcional)
- Completar el pulido visual de formulario y reporte (la v1 prioriza que funcione, no que se vea terminado).
- Vista previa 3D embebida en la propia página antes de descargar el STL.
- Transparencia del matching (mostrar el score o la razón detrás de las 3 opciones).
- Placa/base personalizada grabada en el STL con datos de la búsqueda.
- Costo estimado de vuelo por categoría.
