# Estado actual de Huellitas Saludables

**Fecha de actualización / corte:** 30 de noviembre de 2026, UTC−05.
**Fuente más reciente de resultados:** [auditoría de selector de razas y fecha demo](../../DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md). Cambios locales validados; no se desplegaron ni se modificó la base activa de Render.

## Resumen vigente para continuidad

- **Suite backend general:** la última corrida general anterior, del 27/11, ejecutó 32 archivos; **416/417 pruebas pasaron y 1 falló** en `mascotas.test.js` por interacción/aislamiento de datos. No declarar toda la suite aprobada. En este corte, la prueba aislada de razas pasó **6/6** usando configuración Vitest temporal sin setup de PostgreSQL; ESLint en el servicio y su prueba pasó. La ejecución normal de Vitest intentó iniciar, pero no pudo conectar con PostgreSQL en `localhost:5432`; no se ejecutó la suite general ni cobertura nueva.
- **Frontend:** `npm run build` y `npm run lint` terminaron correctamente el 30/11. No hay suite frontend ni E2E, y no se hizo interacción manual de navegador en este pase.
- **API de razas:** Cat Fact respondió desde Node con 98 nombres; Dog API no respondió al servicio local y el servicio usó su respaldo de 8 razas. Los formatos y metadatos de paginación de Dog API se verificaron mediante la consulta externa de sus páginas; no se considera acreditada su conectividad desde Render.
- **Seed demo:** `back/prisma/seed.js` define `FECHA_DEMO = '2026-12-08'`, conservando las horas y demás datos; las franjas independientes del 28–30/11 permanecen sin cambios. No se ejecutó el seed para comprobar conteos/idempotencia del nuevo día.
- **Base activa Render:** no se modificó. La instancia `huellitas-db` (PostgreSQL 16, `dpg-dc3rqmlg1s2s73chs8o0-a`) sigue con `ipAllowList: []`; la consulta SQL del conector es de solo lectura y la conexión fue rechazada antes de consultar filas. No se abrió el acceso a todas las IP ni se cambió ninguna configuración. Se necesita una vía segura de lectura/escritura para inspeccionar las franjas del 27/11, los conflictos del 8/12 y relaciones asociadas antes de actualizar.
- **Pruebas no hechas:** integración de mascotas con base local, seed/idempotencia 8/12, UI manual, E2E, Docker Compose, SMTP real, carga, CI remoto, backup/restore y aceptación formal. No se desplegó código.
- **Dependencias:** `npm ci` reportó 8 vulnerabilidades (4 moderadas y 4 altas) en un corte anterior; siguen pendientes de triage, no se repitió la instalación como parte de esta ronda.
- **Migraciones:** el árbol del proyecto contiene seis directorios de migración, incluido `0_init`. En esta ronda se aplicaron migraciones exclusivamente en las bases temporales locales y se eliminaron después; no se examinó ni alteró el estado de la base productiva.
- **Seguridad:** los servicios backend aplican autorización por rol y pertenencia para consultas protegidas: el propietario solo accede a sus mascotas y citas propias; un especialista solo consulta sus citas asignadas; recepción/administración tienen los alcances declarados por endpoint. Los recursos ajenos protegidos se ocultan con 404 en los flujos descritos. La interfaz no reemplaza la comprobación backend.
- **Mascotas:** límite de cinco por usuario; la sexta responde HTTP 409 con `MASCOTAS_LIMITE_ALCANZADO` y se presenta el estado visual correspondiente.
- **Historias clínicas:** el propietario consulta únicamente historias de sus mascotas y filtra por año/mes disponibles; el flujo es de solo lectura.
- **Registro de mascotas:** muestra Caninos/Felinos y permite buscar/filtrar razas de forma accesible; el backend usa Dog API para perros y Cat Fact para gatos, sin API key, con normalización, deduplicación, orden, caché, timeout y respaldo local más «Otros». Se conservan los valores `perro`/`gato`, `raza_nombre` y `id_raza`, y el borrado del formulario al registrar con éxito.
- **Despliegue:** acreditado desde el 26/11/2026 en Render (frontend, API y PostgreSQL 16), con verificación de `/health`, login, catálogos y recorrido completo en navegador hasta el panel de administración. Véase la sección «Despliegue en Render» más abajo.
- **No acreditado todavía:** ejecución remota de CI, pruebas E2E, nueva ejecución de backup/restore, recepción/consumo del enlace en buzón real, aceptación formal, prueba integrada del selector con PostgreSQL, respuesta real de Dog API desde el servicio y traslado de la demo en producción. SMTP autentica y Brevo acepta la solicitud con remitente alternativo verificado; el remitente institucional requiere confirmación. El informe del 25/11 describe el ensayo local previo de backup/restore, pero no debe presentarse como repetido. Existe configuración de CI en el repositorio, lo cual no acredita un run remoto.

Enlaces: [auditoría selector y seed 30/11](../../DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md) · [bitácora 30/11](../../DOCS_PROYECTO/back_DOCUMENTACION/BITACORA_SELECTOR_RAZAS_Y_DEMO_2026-11-30.md) · [auditoría de pruebas integrales 27/11](../../DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-27_PRUEBA_INTEGRAL_LOCAL.md) · [bitácora QA 27/11](../../DOCS_PROYECTO/test_DOCUMENTACION/BITACORA_QA_LOCAL_2026-11-27.md) · [auditoría de cierre 25/11](../../DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-25_CIERRE_LISTA_CHEQUEO_T4.md) · [pendientes manuales](../../DOCS_PROYECTO/sustentacion_DOCUMENTACION/00_CIERRE_T4_PENDIENTES_MANUALES.md) · [README del proyecto](../../Readme.md) · [índice de documentación](../../DOCS_PROYECTO/README.md).

## Funcionalidad e interfaz ya documentadas

El flujo de historias clínicas está integrado: el especialista crea y edita una historia desde una cita atendida y el propietario selecciona una mascota para consultar únicamente sus historias. El backend valida pertenencia, roles y textos no vacíos; las mascotas ajenas responden con un `404` genérico. La interfaz del propietario permite filtrar por año y mes disponibles.

También se documentaron y validaron recuperación de contraseña con SMTP local de pruebas, notificaciones in-app y aislamiento de notificaciones por rol. Consulta las auditorías fechadas antes de extrapolar esos resultados a producción.

Las vistas del propietario `/mascotas` y de historia clínica se rediseñaron: listado en tarjetas, atributos resumidos y registros clínicos agrupados por atención. La documentación de interfaz vigente está en `DOCS_PROYECTO/front_DOCUMENTACION/` y `DOCS_PROYECTO/ESTADOS_DE_INTERFAZ.md`.

## Seed demo documentado

La auditoría de continuidad del 24/11 describe un seed con usuarios demo, 30 mascotas distribuidas en 10 propietarios/acudientes, datos base, disponibilidad, citas, historias, notificaciones y cancelaciones. Registra dos ejecuciones sin cambios de conteos y un conjunto reducido compatible con fixtures en `NODE_ENV=test`. Esta evidencia es histórica: no se volvió a ejecutar ni se validó de nuevo el seed en la auditoría de cierre T4 del 25/11.

## Registros históricos (no representan el corte vigente)

Las siguientes entradas se conservan para trazabilidad. Sus cantidades y resultados corresponden a sus fechas respectivas y no sustituyen el resumen vigente de este archivo.

### Validación de continuidad — 24 de noviembre de 2026

- Backend: `npm test` → **388/388 pruebas aprobadas en 29 archivos**.
- Frontend: `npm run build` → **compilación exitosa**.
- PostgreSQL local: cinco migraciones aplicadas en `proyectohs_test` durante la suite y en `proyectohs` mediante `prisma migrate deploy`.
- Idempotencia del seed: dos ejecuciones consecutivas sin duplicados.
- Auditoría: `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-24_CONTINUIDAD_VALIDACION.md`.

### Hallazgos y límites del corte del 24 de noviembre

- La copia validada no usó Docker porque Docker no estaba instalado en ese entorno; se usó PostgreSQL 16 local temporal.
- En ese corte se anotó una discrepancia entre una nota previa del estado (20 mascotas e historias para `USU001`) y el seed recuperado (3 mascotas por cada uno de 10 usuarios). La auditoría del 25/11 no vuelve a resolver esa decisión; no inferir un cambio del seed.
- `/citas/nueva` podía mostrar disponibilidad dependiente del conjunto de datos demo.
- Se registraron 8 vulnerabilidades transitivas durante `npm ci`; no se actualizaron dependencias.

### Límite de mascotas — 24 de noviembre de 2026

Se documentó e implementó el máximo de cinco mascotas por usuario. La API rechaza la sexta con HTTP 409 y código `MASCOTAS_LIMITE_ALCANZADO`; el frontend presenta el estado visual. La auditoría específica registró 22/22 y la suite en aquel corte registró 389/389 en 29 archivos; la auditoría de cierre posterior informa 410/410 en 31 archivos. La prueba viva de navegador del 24/11 se conserva en `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-24_PRUEBA_VIVA_LIMITE_MASCOTAS.md`.

### Filtro de historias por año/mes — 24 de noviembre de 2026

La auditoría de prueba viva documenta que el filtro año/mes muestra solo atenciones del periodo seleccionado, con ejemplos de agosto y noviembre de 2026: `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-24_FILTRO_HISTORIAS_ANIO_MES.md`.

### Cierre de Lista de Chequeo T4 — 25 de noviembre de 2026

- Se documentó autorización por propietario para `GET /api/mascotas/:id`, `GET /api/citas` y `GET /api/citas/:id`; el propietario solo ve lo suyo y el especialista solo sus citas. Recepción/administración mantienen el alcance del endpoint.
- `docker-compose.yml` exige `DB_PASSWORD` y `JWT_SECRET`; el backend falla en producción sin credenciales y el origen CORS predeterminado es `http://localhost:8080`.
- Suite backend **410/410 en 31 archivos**; ESLint configurado en back/front; build correcto; frontend lint 0/0 y backend lint 0 errores/4 advertencias.
- La auditoría informa 8 vulnerabilidades de `npm ci` (4 moderadas/4 altas). Registra un ensayo local previo de backup/restore; el documento de pendientes aclara que no fue reejecutado en ese pase.
- En el corte histórico del 25/11 no había despliegue acreditado; desde el 26/11 Render está acreditado por la auditoría de despliegue. No consta ejecución remota de CI ni E2E.
- Fuentes: `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-25_CIERRE_LISTA_CHEQUEO_T4.md` y `DOCS_PROYECTO/sustentacion_DOCUMENTACION/00_CIERRE_T4_PENDIENTES_MANUALES.md`.

## Reglas de continuidad

Leer primero `AGENTS.md`, después `.agents/README.md`, las reglas/skills aplicables y este archivo. No modificar migraciones ni `schema.prisma` sin autorización explícita. Toda nueva prueba o ejecución permitida debe registrarse en `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/`; separar evidencia previa de cualquier ejecución nueva.

## Prueba local de arranque y suite — 25 de noviembre de 2026

En sandbox aislado sin Docker se instaló PostgreSQL 16.15 y se usaron una base de arranque vacía y una base `_test` desechable. La opción B de `DOCS_PROYECTO/arranque.md` funcionó: `npm run migrate` aplicó seis migraciones; `npm run dev` de backend inició en 3000; `/health` y `/api-docs` respondieron HTTP 200; Vite inició en 5173 y `/` respondió HTTP 200. La suite backend aprobó 410/410 pruebas en 31 archivos; frontend build y lint aprobaron; backend lint terminó con 0 errores y 4 advertencias. `npm ci` en backend reportó 8 vulnerabilidades (4 moderadas, 4 altas). Se detuvieron los servidores, se eliminaron las dos bases temporales/rol y se detuvo PostgreSQL. Docker Compose no se pudo probar porque Docker no está instalado. Véase la auditoría enlazada arriba para comandos y límites.

## Despliegue en Render — 26 de noviembre de 2026

- Rama desplegada: `SUSTENTACION4º` del repositorio `sanlith340-droid/Huellitas_Saludables_PRO`, en la región Ohio con planes Free.
- Recursos: base PostgreSQL 16 `huellitas-db` (caduca el 26/12/2026), API Docker `huellitas-api` y sitio estático `huellitas-web`.
- URLs verificadas: frontend https://huellitas-web-28qj.onrender.com · API https://huellitas-api-l0dx.onrender.com · salud `/health` · Swagger `/api-docs/`.
- Verificación: `/health` 200 con base conectada; login de administrador 200 con CORS correcto; `/api/mascotas`, `/api/razas` y `/api/disponibilidad` 200; recorrido en navegador desde `/login` hasta el panel de administración con datos reales (7 cuentas de personal, 3 especialistas, 3 recepcionistas, 1 administrador).
- Datos demo: el primer arranque se hizo con `NODE_ENV=development` y `DB_SEED=true`; después se cambió a `production` con `DB_SEED=false`.
- SMTP (evidencia previa): la auditoría de despliegue informó que el proveedor aceptó la autenticación y registró el envío como *Sent*; se omiten credenciales e identificadores de cuenta. Este resultado no comprueba que una persona recibiera o consumiera el enlace. Esta ronda local no intentó enviar correos.
- Limitaciones del plan Free: la base caduca a los 30 días, el servicio se suspende tras 15 minutos sin tráfico y no hay discos persistentes.
- Fuente: `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-26_DESPLIEGUE_RENDER.md` y `DOCS_PROYECTO/sustentacion_DOCUMENTACION/D3_IMPLANTACION_Y_DESPLIEGUE/GUIA_DESPLIEGUE_Y_AMBIENTES.md`.

## Siguiente paso

Para completar la solicitud productiva, se necesita una ruta de escritura segura hacia `huellitas-db`; primero revisar las nueve franjas de demo del 27/11 y las del 8/12, confirmar citas vinculadas y conflictos, y solo después trasladar transaccionalmente las filas conservando sus horas/estados. No abrir a todas las IP ni desplegar este código sin una autorización posterior. Con PostgreSQL local disponible, corregir el aislamiento de `mascotas.test.js` y ejecutar de nuevo la suite general/cobertura en una base `_test` desechable. Los pendientes de buzón real, remitente institucional, CI remoto, backup/restore y aceptación formal siguen separados y no se consideran cubiertos por esta ronda.

## Diagnóstico de conexión al login — 27 de noviembre de 2026

Se investigó el aviso «No hay conexión con la clínica» sin usar credenciales. El frontend público respondió HTTP 200, el bundle contiene la URL base correcta de la API y el preflight CORS de `/api/auth/login` respondió HTTP 204. La primera solicitud de salud de la API excedió 35 s; la siguiente respondió HTTP 200 en 2,07 s con `success: true` y «Servicio y base de datos activos». Diagnóstico probable: cold start/despertar del backend Render después de inactividad, no una base apagada; no se inspeccionaron logs del proveedor ni se probó un login real. Véase `DOCS_PROYECTO/auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-27_DIAGNOSTICO_CONEXION_LOGIN.md` y `DOCS_PROYECTO/back_DOCUMENTACION/BITACORA_DIAGNOSTICO_CONEXION_LOGIN_2026-11-27.md`. Próximo paso: abrir `/health`, esperar la respuesta saludable y reintentar el login; si persiste, solicitar solo el código HTTP de la petición sin contraseñas, cuerpo ni tokens.
