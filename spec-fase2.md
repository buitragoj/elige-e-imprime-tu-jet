# Spec: Elige e Imprime tu Jet — Fase 2
Fecha: 2026-07-13

## Overview
Segunda fase del proyecto, sobre la base ya construida y verificada en la Fase 1. No agrega funcionalidad nueva de negocio — pule dos cosas que la Fase 1 dejó deliberadamente sin terminar: la presentación visual de la app, y la posibilidad de ver el jet elegido en 3D, rotándolo con el mouse, antes de descargar el STL.

## Usuarios objetivo
Los mismos de la Fase 1: público colombiano que usa la app como experiencia de portfolio, no compradores reales. Nada cambia acá — esta fase no agrega usuarios ni casos de uso nuevos, solo mejora la experiencia de los que ya existían.

## Alcance

### La v2 SÍ hace
1. **Pulido visual** del formulario y del reporte (tipografía, espaciado, jerarquía visual) — la Fase 1 explícitamente dejó esto para después.
2. **Visor 3D interactivo embebido** en la vista de reporte: el usuario puede rotar con el mouse el modelo del jet elegido antes de decidir descargar el STL.

### La v2 NO hace
- No cambia el matching, el catálogo ni el cálculo de ciudad alcanzable — esa lógica ya quedó cerrada y probada en la Fase 1.
- No agrega transparencia del matching (score/comparación), placa personalizada en el STL, ni costo estimado de vuelo — siguen en el backlog general del roadmap, fuera de esta fase.
- No cambia el origen fijo en Bogotá.
- No reemplaza la descarga del STL — el visor es un adelanto antes de descargar, no un sustituto del archivo.

## Comportamiento esperado
1. El usuario llega a la vista de reporte de un jet (igual que en la Fase 1).
2. Además de la tabla de specs y el texto de ciudad alcanzable, ahora ve un visor 3D embebido con el modelo de ese jet ya cargado.
3. Puede arrastrar con el mouse para rotar el modelo y verlo desde distintos ángulos.
4. El botón de descarga del STL sigue funcionando igual que antes, debajo o al lado del visor.
5. Mientras el modelo carga, el visor muestra un estado de carga simple (no una pantalla en blanco).

## Errores y seguridad
- Si el navegador no soporta WebGL (poco común, pero posible), el visor debe mostrar un mensaje claro ("Tu navegador no soporta vista previa 3D") y igual dejar disponible el botón de descarga del STL — el visor es una mejora, nunca debe bloquear la función principal de la Fase 1.
- No hay datos personales ni llamadas a APIs externas nuevas: el visor renderiza los mismos archivos `.stl` que ya están en `stl/`, todo local.

## Éxito
Que los 12 jets carguen correctamente en el visor 3D y se puedan rotar sin errores, y que un vistazo rápido a la app se sienta visiblemente más terminada que la versión de la Fase 1 (que era funcional pero explícitamente sin pulir).

## V2 (opcional)
No aplica — esta fase ya es la "v2" del proyecto. Lo que quede sin resolver pasa al backlog general del roadmap (transparencia de matching, placa personalizada, costo de vuelo).
