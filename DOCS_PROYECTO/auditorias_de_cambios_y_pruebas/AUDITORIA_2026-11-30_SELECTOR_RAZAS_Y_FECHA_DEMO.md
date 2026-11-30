# Auditoría: selector buscable de razas y fecha demo

**Fecha y hora:** 30 de noviembre de 2026 (UTC−05).  
**Entorno:** copia de trabajo en sandbox; se conservó intacto el ZIP original.  
**Objetivo:** implementar búsqueda dinámica de razas según especie y cambiar la fecha del seed demo del 27/11 al 8/12, manteniendo horas y demás datos. También se intentó completar el traslado en la base activa de Render.

## Cambios locales

El servicio `back/app/services/raza.service.js` consulta Dog API para perros y Cat Fact para gatos. Dog API expone `data[].attributes.name` y metadatos `meta.pagination`; el servicio recorre las páginas anunciadas, en lotes de hasta tres, con máximo de 20 páginas. Cat Fact expone `data[].breed` y se consulta con `limit=100`. Los dos formatos pasan por normalización, deduplicación que ignora mayúsculas/acentos, descarte de nombres vacíos o excesivos y orden alfabético. Se conserva caché por especie, timeout de 10 segundos y catálogo local de respaldo. Los endpoints y formatos se contrastaron con las respuestas públicas consultadas [1] [2].

`front/src/components/FormularioMascota.tsx` incorpora un campo de búsqueda asociado a la etiqueta **Buscar raza**, filtrado inmediato sin distinguir acentos o mayúsculas y anuncios accesibles del número de coincidencias o de la ausencia de resultados. La selección continúa siendo un `select`; se mantienen «Otros», el campo personalizado, el contrato `raza_nombre` y la limpieza de búsqueda y raza al cambiar de especie. Los estados de carga y el fallback permiten seguir con el formulario cuando el catálogo externo no está disponible.

`back/prisma/seed.js` cambia `FECHA_DEMO` de `2026-11-27` a `2026-12-08`. No se alteraron las horas definidas para las tres citas de cada especialista ni los demás datos del seed. Las franjas independientes del 28 al 30 de noviembre permanecen intactas. La guía operativa existente se actualizó para describir el 8/12; el informe original del seed del 23/11 se conserva como evidencia histórica.

La integración de `GET /api/razas/catalogo` en `back/tests/integration/mascotas.test.js` ahora fuerza el fallo de proveedor con un mock. La prueba deja de manipular `API_NINJAS_KEY`, ya obsoleta, y continúa verificando el fallback y la autenticación.

## Validaciones ejecutadas

- Backend: `npm ci` finalizó e invocó `prisma generate`. Vitest aislado con configuración temporal, sin `globalSetup` PostgreSQL, ejecutó `tests/unit/services/raza.service.test.js`: **6/6 aprobadas**. ESLint en `raza.service.js`, la prueba unitaria y la integración terminó sin errores; `node --check` pasó en esos tres archivos y en `seed.js`.
- Frontend: `npm ci`, `npm run build` y `npm run lint` finalizaron con código 0. El build incluye el chequeo TypeScript. No hay suite frontend ni E2E declarada y no se hizo recorrido manual en navegador.
- La ejecución normal de Vitest no se completó: su setup global requiere PostgreSQL en `localhost:5432` y devolvió `ECONNREFUSED`; un intento con filtro también informó que no encontró el archivo antes de inicializar el setup. Por eso se usó la configuración temporal que selecciona explícitamente el test puro. No se ejecutó la suite completa, no se generó cobertura y no se aplicaron migraciones ni seed a una base local.
- Prueba del servicio desde Node contra proveedores: Cat Fact respondió y produjo **98 razas** (`origen: api`). Dog API no respondió en esa ejecución local y el servicio devolvió su fallback de **8 razas** (`origen: respaldo`). La conectividad de Dog API desde Render no está demostrada.
- `npm ci` backend informó **8 vulnerabilidades: 4 moderadas y 4 altas**. No se ejecutó `npm audit fix` ni se cambiaron dependencias.

Los resultados son de esta copia local; no acreditan despliegue, aceptación visual ni ejecución de seed.

## Base activa de Render: sin cambios

Se confirmó que el recurso activo es `huellitas-db`, PostgreSQL 16, `dpg-dc3rqmlg1s2s73chs8o0-a`, estado `available`. La instancia reporta `ipAllowList: []`. La consulta SQL del conector Render es de solo lectura; además, el intento previo de consulta fue rechazado antes de ejecutar SQL por la lista de IP vacía. El conector no ofrece una operación de escritura PostgreSQL.

**No se actualizó ninguna fila de la base activa:** no se inspeccionaron las franjas del 27/11 o del 8/12, no se comprobó una posible colisión en la restricción `(id_usuario, fecha, hora)` y no se modificaron disponibilidades, citas, historias, cancelaciones ni notificaciones. Tampoco se abrió la base a todas las IP, se alteró su lista de acceso, se cambió la configuración del servicio ni se desplegó código.

Antes de mover datos productivos se necesita una ruta de escritura autorizada desde un entorno confiable. La revisión debe identificar las nueve franjas demo de ESP001–ESP003 a las 09:00, 11:00 y 14:00 del 27/11, inspeccionar cada franja homóloga del 8/12 y revisar las citas/relaciones asociadas. Si existe una colisión, el traslado debe detenerse y resolverse antes de escribir. La hora, el estado y los enlaces por `id_disponibilidad` deben conservarse; la fecha efectiva de las citas vinculadas seguirá a la franja, sin cambiar sus estados ni historias.

## Estado y próximos pasos

No desplegar estos cambios sin una nueva autorización. Para concluir la parte de Render, habilitar una vía temporal y acotada de escritura desde un entorno de confianza o ejecutar un procedimiento SQL revisado desde la consola/cliente autorizado. Primero se deben compartir o revisar los resultados de solo lectura de ambos días; solo entonces se puede aplicar una transacción protegida por detección de conflictos y comprobar los conteos después.

**Referencias**

[1]: https://dogapi.dog/api/v2/breeds "Dog API v2 breeds"
[2]: https://catfact.ninja/breeds?limit=100 "Cat Fact breeds endpoint"
