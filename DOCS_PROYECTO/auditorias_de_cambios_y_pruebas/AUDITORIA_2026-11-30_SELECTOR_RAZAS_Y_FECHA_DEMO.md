# Auditoría: selector buscable de razas y fecha demo



**Fecha:** 30 de noviembre de 2026 (UTC−05). La copia de trabajo se actualiza aparte; el ZIP original se conserva intacto.



## Cambios



El backend consulta Dog API v2 para perros (`data[].attributes.name`, con paginación) y Cat Fact para gatos (`data[].breed`, `limit=100`). Normaliza, deduplica sin distinguir acentos ni mayúsculas, descarta nombres inválidos, ordena alfabéticamente y mantiene caché, timeout de 10 s y catálogo local de respaldo.



`FormularioMascota.tsx` ofrece búsqueda por especie con filtrado inmediato y anuncios accesibles de coincidencias/sin resultados. Conserva carga/error, fallback, «Otros», campo personalizado, limpieza al cambiar de especie y persistencia compatible con `raza_nombre`.



`back/prisma/seed.js` usa `2026-12-08`; se mantienen horas 09:00, 11:00 y 14:00 y el resto de los datos demo. Las franjas del 28–30/11 no cambian. Tras la migración activa se restauró `start: tsx server.js` y se retiró el lanzador temporal.



## Pruebas y límites



El test aislado de razas pasó **6/6**; ESLint y `node --check` backend pasaron. `npm ci`, build TypeScript/Vite y lint frontend terminaron con código 0. El CI [run 46480417180](https://github.com/sanlith340-droid/Huellitas_Saludables_PRO/actions/runs/46480417180) dejó en verde los jobs frontend y backend, incluida la suite backend con cobertura.



Vitest local completo no conectó a PostgreSQL en `localhost:5432` (`ECONNREFUSED`); no se ejecutó seed local ni E2E/recorrido manual del formulario. La consulta local devolvió 98 razas de Cat Fact. Dog API no respondió en esa ejecución y activó el fallback de ocho razas; no se afirma conectividad de Dog API desde Render. `npm ci` backend informó 8 vulnerabilidades (4 moderadas, 4 altas); no se ejecutó `npm audit fix` ni se cambiaron dependencias.



## Base activa de Render



El preflight de `huellitas-db` (PostgreSQL 16) encontró 9 franjas origen del 27/11, cero destino y cero colisiones. El deploy `dep-dc6rp0vlot8c73cf1mhg` aplicó la transacción desde la conexión interna del API: **9 movidas, 0 restantes**, destino 8/12/2026 e IDs originales 91–99. Se conservaron especialistas ESP001–ESP003, horas 09:00/11:00/14:00, estado ocupado, **9 citas, 3 historias clínicas y 6 cancelaciones**; se actualizaron **3 notificaciones**. No se abrió acceso público ni se cambió la lista de IP permitidas.



Después se vació `DEMO_DATE_MIGRATION_MODE`. El redeploy `dep-dc6rpshksfps73fdbphg` quedó `live`, con `mode=disabled`, `status=skipped`; `https://huellitas-api-l0dx.onrender.com/health` respondió HTTP 200. Salud básica no equivale a aceptación funcional completa.



## Publicación



La PR [#2](https://github.com/sanlith340-droid/Huellitas_Saludables_PRO/pull/2) se fusionó en `SUSTENTACION4º` con `81cf9333c608f32884bfea7ad9fd7a376d4c67ae`. Su deploy de preview no escribió datos (`dataChanged=false`); la aplicación posterior sí quedó confirmada por logs y conteos anteriores.



**Referencias:** [Dog API v2](https://dogapi.dog/api/v2/breeds) · [Cat Fact](https://catfact.ninja/breeds?limit=100)

