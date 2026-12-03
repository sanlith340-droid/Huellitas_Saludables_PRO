# Documentación de pruebas

Esta carpeta reúne la estrategia de pruebas y las instrucciones para ejecutar la suite.

| Documento | Contenido |
|---|---|
| [Plan Maestro de Pruebas v1.2](PLAN_MAESTRO_DE_PRUEBAS.md) | Borrador para revisión/aprobación, adaptado metodológicamente a ISO/IEC/IEEE 29119-3; alcance, riesgos, criterios, secuencia, responsables y límites. |
| [Plan Maestro de Pruebas PDF](PLAN_MAESTRO_DE_PRUEBAS.pdf) | Copia de lectura del plan; prevalece el Markdown como fuente editable. |
| [Matriz de casos PMP v1.2](Matriz_Casos_de_Prueba_PMP_v1.2.xlsx) | 78 casos planificados, exclusiones, trazabilidad, preparación y formatos de registro; no contiene ejecuciones nuevas. |
| [Ejecución de pruebas](EJECUCION.md) | Cómo ejecutar unitarias e integración con Docker o PostgreSQL local, con advertencias para proteger la base de datos. |
| [Seed demo del 8 de diciembre](SEED_DEMO_27_NOVIEMBRE.md) | Preparación, recorrido manual, conteos esperados y separación entre seed modificado y traslado pendiente de Render. |

## Resumen actual

- **Existe:** pruebas unitarias e integración backend con Vitest/Supertest y PostgreSQL.
- **Evidencia manual documentada:** validación de formularios y algunos flujos, registrada en [`BITACORA_VALIDACION_FORMULARIOS.md`](../back_DOCUMENTACION/BITACORA_VALIDACION_FORMULARIOS.md).
- **Falta formalizar o implementar:** pruebas automatizadas de frontend, E2E de sistema, aceptación, pruebas dirigidas por IA como proceso supervisado, rendimiento/carga/estrés, compatibilidad y protocolo de usabilidad.
- **Seguridad:** hay pruebas focalizadas en backend, pero no equivalen a una auditoría completa ni a una prueba de penetración.

No se afirma que una prueba esté aprobada solo porque aparece código: para cada ejecución consulta o añade un reporte fechado siguiendo [`EJECUCION.md`](EJECUCION.md).

**Estado de evidencia:** la suite general local más reciente documentada (27/11/2026) ejecutó 32 archivos: **416/417 pruebas pasaron y 1 falló** en `mascotas.test.js`; no debe declararse totalmente aprobada. En la actualización del 30/11, la prueba unitaria enfocada del servicio de razas pasó **6/6** mediante una configuración temporal sin setup PostgreSQL; el build y lint frontend pasaron y ESLint en los dos archivos backend modificados pasó. La ejecución normal de Vitest se bloqueó antes de la suite porque PostgreSQL no estaba disponible en `localhost:5432`; no se ejecutó la suite general ni se midió cobertura. Los resultados completos y el bloqueo de acceso a Render están en la [auditoría fechada del 30/11](../auditorias_de_cambios_y_pruebas/AUDITORIA_2026-11-30_SELECTOR_RAZAS_Y_FECHA_DEMO.md). Los 78 casos del PMP son planificación, no ejecuciones. Los 140 casos manuales reportados sin IDs/pasos fuente se conservan como brecha; esta matriz no los reemplaza.
