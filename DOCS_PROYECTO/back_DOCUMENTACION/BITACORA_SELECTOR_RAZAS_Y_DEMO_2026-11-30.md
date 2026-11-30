# Bitácora: catálogo buscable de razas y fecha demo — 30/11/2026

## Cambios

Se reemplazó el proveedor del catálogo backend por Dog API para perros y Cat Fact para gatos. El servicio interpreta sus estructuras reales, recorre la paginación canina, deduplica y ordena, mantiene caché y timeout y entrega un catálogo local si el proveedor falla. En el formulario se añadió búsqueda filtrada accesible; se conserva «Otros», se limpia la selección al cambiar especie y persiste el mismo `raza_nombre` que antes.

En el seed, `FECHA_DEMO` pasó de `2026-11-27` a `2026-12-08`. Se mantuvieron las horas 09:00, 11:00 y 14:00, los estados, citas y demás datos. Las franjas independientes de 28–30/11 no cambiaron. La prueba de integración del catálogo ahora simula una respuesta HTTP 503 en lugar de borrar una variable de API key que dejó de usarse.

## Validación local

El test unitario aislado del servicio pasó **6/6** mediante una configuración temporal que no ejecuta el setup global PostgreSQL. ESLint y `node --check` pasaron en los archivos backend modificados. El build TypeScript/Vite y ESLint frontend pasaron. La consulta real desde Node obtuvo 98 nombres de Cat Fact; Dog API no estuvo disponible en esa solicitud y activó el fallback local de ocho razas. No se ejecutó el seed nuevo ni se hizo prueba visual o E2E.

La ejecución estándar de Vitest no completó porque su setup global intentó conectarse a PostgreSQL en `localhost:5432`, que no estaba disponible. La suite general previa (27/11) fue 416/417, con un fallo; este resultado no se altera ni se declara resuelto. `npm ci` backend informó 8 vulnerabilidades (4 moderadas/4 altas); no se modificaron dependencias.

## Base Render

La base activa confirmada es `huellitas-db`, PostgreSQL 16 (`dpg-dc3rqmlg1s2s73chs8o0-a`). Su lista `ipAllowList` estaba vacía; la consulta PostgreSQL del conector falló antes de leer datos y ese conector solo ejecuta consultas de solo lectura. No se cambió ninguna fila ni configuración de acceso. Quedan pendientes la inspección de las franjas demo del 27/11 y del 8/12, la detección de colisiones en la clave `(id_usuario, fecha, hora)` y la actualización transaccional de las nueve franjas con sus citas vinculadas.

La copia de trabajo no se desplegó. El ZIP original permanece sin modificaciones. Para el detalle de comandos, fuentes y límites, consulta [la auditoría fechada del 30/11](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md).
