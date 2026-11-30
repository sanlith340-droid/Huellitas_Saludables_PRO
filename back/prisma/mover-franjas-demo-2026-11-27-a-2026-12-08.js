const MODE = String(process.env.DEMO_DATE_MIGRATION_MODE || '').trim().toLowerCase();
const SOURCE_DATE = '2026-11-27';
const TARGET_DATE = '2026-12-08';
const SPECIALISTS = ['ESP001', 'ESP002', 'ESP003'];
const HOURS = ['09:00:00', '11:00:00', '14:00:00'];
const EXPECTED_KEYS = new Set(SPECIALISTS.flatMap((id) => HOURS.map((hour) => `${id}|${hour}`)));
const OLD_DATE_TOKENS = ['2026-11-27', '27 de noviembre', '27/11/2026'];
const DATE_REPLACEMENTS = [
  ['2026-11-27', '2026-12-08'],
  ['27 de noviembre', '8 de diciembre'],
  ['27/11/2026', '08/12/2026'],
];

function asUtcDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

function asUtcTime(value) {
  const [hours, minutes, seconds] = value.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, seconds));
}

function formatTime(value) {
  return `${String(value.getUTCHours()).padStart(2, '0')}:${String(value.getUTCMinutes()).padStart(2, '0')}:${String(value.getUTCSeconds()).padStart(2, '0')}`;
}

function slotKey(row) {
  return `${row.id_usuario}|${formatTime(row.hora)}`;
}

function hasExpectedSlots(rows) {
  return rows.length === EXPECTED_KEYS.size
    && new Set(rows.map(slotKey)).size === EXPECTED_KEYS.size
    && rows.every((row) => EXPECTED_KEYS.has(slotKey(row)));
}

function summarizeSlot(row, citas) {
  const related = citas.filter((cita) => cita.id_disponibilidad === row.id_disponibilidad);
  return {
    id_disponibilidad: row.id_disponibilidad,
    id_usuario: row.id_usuario,
    hora: formatTime(row.hora),
    estado_franja: row.estado,
    citas_asociadas: related.length,
    estados_cita: related.reduce((counts, cita) => {
      counts[cita.estado] = (counts[cita.estado] || 0) + 1;
      return counts;
    }, {}),
    historias_clinicas: related.filter((cita) => Boolean(cita.historiaClinica)).length,
    cancelaciones: related.filter((cita) => Boolean(cita.cancelacion)).length,
  };
}

function statusFor(source, target) {
  if (hasExpectedSlots(source) && target.length === 0) return 'ready_to_apply';
  if (source.length === 0 && hasExpectedSlots(target)) return 'destination_matches_but_source_missing';
  if (target.length > 0) return 'blocked_target_conflict';
  if (source.length === 0) return 'blocked_source_missing';
  return 'blocked_unexpected_source_rows';
}

function updateDateText(message) {
  return DATE_REPLACEMENTS.reduce((updated, [oldText, newText]) => updated.replaceAll(oldText, newText), message);
}

async function readSnapshot(tx) {
  const whereForDate = (date) => ({
    id_usuario: { in: SPECIALISTS },
    fecha: asUtcDate(date),
    hora: { in: HOURS.map(asUtcTime) },
  });
  const [source, target] = await Promise.all([
    tx.disponibilidad.findMany({ where: whereForDate(SOURCE_DATE), orderBy: [{ id_usuario: 'asc' }, { hora: 'asc' }] }),
    tx.disponibilidad.findMany({ where: whereForDate(TARGET_DATE), orderBy: [{ id_usuario: 'asc' }, { hora: 'asc' }] }),
  ]);
  const ids = [...source, ...target].map((row) => row.id_disponibilidad);
  const citas = ids.length
    ? await tx.cita.findMany({
      where: { id_disponibilidad: { in: ids } },
      select: {
        id_cita: true,
        id_disponibilidad: true,
        estado: true,
        historiaClinica: { select: { id_historia_clinica: true } },
        cancelacion: { select: { id_cancelacion: true } },
      },
    })
    : [];
  const citaIds = citas.map((cita) => cita.id_cita);
  const notificaciones = ids.length
    ? await tx.notificacion.findMany({
      where: {
        OR: [
          { id_disponibilidad: { in: ids } },
          ...(citaIds.length ? [{ id_cita: { in: citaIds } }] : []),
        ],
      },
      select: { id_notificacion: true, mensaje: true },
    })
    : [];
  const sourceIds = new Set(source.map((row) => row.id_disponibilidad));
  const citasOrigen = citas.filter((cita) => sourceIds.has(cita.id_disponibilidad));

  return {
    source,
    target,
    citas,
    notificaciones,
    status: statusFor(source, target),
    sourceSummary: source.map((row) => summarizeSlot(row, citas)),
    targetSummary: target.map((row) => summarizeSlot(row, citas)),
    citasOrigen: citasOrigen.length,
    historiasOrigen: citasOrigen.filter((cita) => Boolean(cita.historiaClinica)).length,
    cancelacionesOrigen: citasOrigen.filter((cita) => Boolean(cita.cancelacion)).length,
    mensajesConFechaAntigua: notificaciones.filter((item) => OLD_DATE_TOKENS.some((token) => item.mensaje.includes(token))).length,
  };
}

async function main() {
  if (!['preview', 'apply'].includes(MODE)) {
    console.info(JSON.stringify({ event: 'demo_date_migration', mode: MODE || 'disabled', status: 'skipped' }));
    return;
  }

  const { prisma } = await import('../app/config/prisma.js');
  try {
    const result = await prisma.$transaction(async (tx) => {
      const snapshot = await readSnapshot(tx);
      if (MODE === 'preview' || snapshot.status !== 'ready_to_apply') {
        return {
          event: 'demo_date_migration',
          mode: MODE,
          status: MODE === 'preview' ? 'preview' : snapshot.status,
          preflightStatus: snapshot.status,
          sourceDate: SOURCE_DATE,
          targetDate: TARGET_DATE,
          sourceCount: snapshot.source.length,
          targetConflicts: snapshot.target.length,
          expectedSlotCount: EXPECTED_KEYS.size,
          sourceRows: snapshot.sourceSummary,
          targetRows: snapshot.targetSummary,
          relatedAppointments: snapshot.citasOrigen,
          relatedHistories: snapshot.historiasOrigen,
          relatedCancellations: snapshot.cancelacionesOrigen,
          notificationsWithOldDateText: snapshot.mensajesConFechaAntigua,
          dataChanged: false,
        };
      }

      const sourceIds = snapshot.source.map((row) => row.id_disponibilidad);
      const moved = await tx.disponibilidad.updateMany({
        where: { id_disponibilidad: { in: sourceIds }, fecha: asUtcDate(SOURCE_DATE) },
        data: { fecha: asUtcDate(TARGET_DATE) },
      });
      if (moved.count !== EXPECTED_KEYS.size) {
        throw new Error(`EXPECTED_${EXPECTED_KEYS.size}_ROWS_BUT_UPDATED_${moved.count}`);
      }

      let notificationsUpdated = 0;
      for (const notification of snapshot.notificaciones) {
        const mensaje = updateDateText(notification.mensaje);
        if (mensaje !== notification.mensaje) {
          await tx.notificacion.update({
            where: { id_notificacion: notification.id_notificacion },
            data: { mensaje },
          });
          notificationsUpdated += 1;
        }
      }

      const verification = await readSnapshot(tx);
      if (verification.source.length !== 0 || !hasExpectedSlots(verification.target)) {
        throw new Error('POST_UPDATE_VERIFICATION_FAILED');
      }

      return {
        event: 'demo_date_migration',
        mode: MODE,
        status: 'applied',
        sourceDate: SOURCE_DATE,
        targetDate: TARGET_DATE,
        rowsMoved: moved.count,
        sourceRemaining: verification.source.length,
        targetRows: verification.targetSummary,
        relatedAppointmentsPreserved: snapshot.citasOrigen,
        historiesPreserved: snapshot.historiasOrigen,
        cancellationsPreserved: snapshot.cancelacionesOrigen,
        notificationMessagesUpdated: notificationsUpdated,
        dataChanged: true,
      };
    }, { isolationLevel: 'Serializable', timeout: 20000 });

    console.info(JSON.stringify(result));
  } catch (error) {
    console.error(JSON.stringify({
      event: 'demo_date_migration',
      mode: MODE,
      status: 'error_recheck_required',
      errorCode: error?.code || error?.name || 'ERROR',
      dataChanged: 'verify_before_retry',
    }));
  } finally {
    await prisma.$disconnect();
  }
}

await main();
