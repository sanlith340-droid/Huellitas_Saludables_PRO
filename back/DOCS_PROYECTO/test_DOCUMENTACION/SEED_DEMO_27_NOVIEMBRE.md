# Escenario de prueba: demo del 8 de diciembre de 2026 (antes 27 de noviembre)

> Guía prospectiva para la demostración del **8/12/2026**. La semilla declara 3 mascotas por cada uno de 10 usuarios demo (30 en total) y 3 notificaciones por especialista (9 en total); estas cantidades son las definidas por el código, no resultados de una ejecución de este pase ni aceptación. Las franjas independientes del 28–30/11 no forman parte del traslado.
>
> El código de `back/prisma/seed.js` fija ahora la fecha demo en `2026-12-08`. Este cambio de código no ejecuta el seed ni migra por sí solo datos ya almacenados. La actualización de la base activa de Render está documentada como pendiente de acceso seguro en la [auditoría del 30/11](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md).

## Propósito

Validar que una instalación limpia pueda mostrar el funcionamiento integrado de Huellitas Saludables sin insertar manualmente los datos de la sustentación.

## Preparación segura

Usar una base PostgreSQL exclusiva de pruebas cuyo nombre termine en `_test`. No usar producción ni datos personales reales.

```bash
cd back
NODE_ENV=test npx prisma migrate deploy
NODE_ENV=test SEED_DEMO=true npm run seed
```

Para repetir la prueba de idempotencia:

```bash
NODE_ENV=test SEED_DEMO=true npm run seed
```

## Datos esperados

- 3 especialistas.
- 30 mascotas relacionadas con 10 propietarios/acudientes (3 por cuenta).
- 9 franjas demo del 8/12/2026, 3 por especialista, conservando sus horas definidas en `seed.js`.
- 9 citas del 8/12/2026: 3 atendidas, 3 canceladas y 3 pendientes.
- 30 historias clínicas demo (mínimo 3 por cada uno de los 10 usuarios); entre ellas, 3 corresponden a las citas atendidas demostrativas del 8/12.
- 9 notificaciones para especialistas (3 por especialista).
- 3 registros de cancelación.

Después de la segunda ejecución, los conteos deben mantenerse iguales.

## Recorrido manual sugerido

1. Iniciar sesión con un especialista demo y abrir sus citas del 8/12/2026.
2. Mostrar una cita atendida y abrir su historia clínica.
3. Editar diagnóstico, tratamiento u observaciones y guardar.
4. Iniciar sesión como propietario relacionado con la mascota y seleccionar esa mascota.
5. Consultar la historia en modo solo lectura.
6. Volver al panel del especialista y mostrar sus tres notificaciones demo.
7. Mostrar la cita pendiente y la cancelada, incluida su información de cancelación.
8. Confirmar que un propietario no puede consultar historias de una mascota ajena.

## Separación de la suite automatizada

`npm test` establece `NODE_ENV=test` y carga el seed base sin la demo. Esto conserva los fixtures que requieren 30 franjas históricas y especialistas sin notificaciones iniciales. La demo solo se activa con `SEED_DEMO=true` o en una ejecución normal fuera de `NODE_ENV=test`.

## Evidencia y límites

La validación del escenario consignada el 23/11/2026 corresponde a la fecha antigua del 27/11 y obtuvo 388/388 pruebas backend, build frontend y conteos demo idempotentes; es evidencia histórica, no acredita el nuevo día 8/12. Se conserva en [AUDITORIA_2026-11-23_SEED_DEMO_27_NOVIEMBRE.md](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-23_SEED_DEMO_27_NOVIEMBRE.md).

La última suite general local documentada el 27/11 ejecutó 32 archivos: 416/417 pruebas pasaron y 1 falló por interacción/aislamiento de datos en `mascotas.test.js`; por ello no se declara completamente aprobada. Los resultados de esa fecha tampoco validan los cambios actuales. Consulta la [auditoría integral local](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-27_PRUEBA_INTEGRAL_LOCAL.md).

No se ha ejecutado de nuevo el seed ni se ha comprobado su idempotencia para el 8/12 en esta actualización. Tampoco se ha movido aún la base activa de Render: no se cambió ninguna fila, franja, cita, historia o notificación productiva. La herramienta de consulta conectada a Render solo permite lecturas y el acceso a la base activa fue bloqueado por una lista de IP permitidas vacía; se requiere una vía segura de escritura para inspeccionar conflictos y aplicar el movimiento.
