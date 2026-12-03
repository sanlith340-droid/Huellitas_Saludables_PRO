# Bitácora: selector buscable de razas y fecha demo — 30/11/2026



## Cambios



El servicio de razas consulta Dog API v2 para perros y Cat Fact para gatos; interpreta sus estructuras, pagina el catálogo canino, normaliza, deduplica y ordena nombres, conserva caché y timeout y devuelve un catálogo local si falla el proveedor. El formulario incluye búsqueda accesible por especie, estados de carga/error y fallback, conserva «Otros» y persiste el valor en `raza_nombre`.



En `back/prisma/seed.js`, la fecha demo es `2026-12-08`; se mantienen las horas 09:00, 11:00 y 14:00 y el resto de los datos. Las franjas del 28–30/11 quedan intactas. El backend vuelve a `start: tsx server.js`; el lanzador temporal de migración fue retirado.



## Validación



El test aislado de razas pasó **6/6**; ESLint y `node --check` backend pasaron. El build TypeScript/Vite y el lint frontend pasaron. CI [run 46480417180](https://github.com/sanlith340-droid/Huellitas_Saludables_PRO/actions/runs/46480417180) confirmó en verde los jobs frontend y backend, incluida la suite backend con cobertura.



La suite estándar local no conectó a PostgreSQL en `localhost:5432` (`ECONNREFUSED`); no se ejecutó seed local ni E2E/recorrido manual del formulario. La consulta local obtuvo 98 razas de Cat Fact; Dog API no respondió y se activó el fallback local de ocho. `npm ci` backend informó 8 vulnerabilidades (4 moderadas, 4 altas); no se cambió ninguna dependencia.



## Base activa de Render



El preflight de `huellitas-db` (PostgreSQL 16) encontró nueve franjas el 27/11, cero filas destino y cero colisiones. El deploy `dep-dc6rp0vlot8c73cf1mhg` aplicó el cambio mediante el API y su conexión interna: **9 filas movidas, 0 restantes en origen**, con IDs 91–99, especialistas ESP001–ESP003, mismas horas, estado ocupado y fecha destino 8/12/2026. Se conservaron **9 citas, 3 historias clínicas y 6 cancelaciones** y se actualizaron **3 notificaciones**. No se alteró `ipAllowList` ni se abrió PostgreSQL a IP públicas.



Después del apply se vació `DEMO_DATE_MIGRATION_MODE`. El redeploy `dep-dc6rpshksfps73fdbphg` quedó `live`, con `mode=disabled` y `status=skipped`; `/health` del API respondió HTTP 200. Es una comprobación de salud básica, no una aceptación completa de todos los flujos.



## Publicación y entrega



La PR [#2](https://github.com/sanlith340-droid/Huellitas_Saludables_PRO/pull/2) se fusionó en `SUSTENTACION4º` con `81cf9333c608f32884bfea7ad9fd7a376d4c67ae`. El ZIP original permanece intacto; la copia actualizada y sus artefactos se entregan aparte. Para el detalle de fuentes, comandos y límites, consulta la [auditoría del 30/11](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md).

