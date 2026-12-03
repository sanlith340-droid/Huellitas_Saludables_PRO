import logger from '../utils/logger.js';

const ENDPOINTS = Object.freeze({
  perro: 'https://dogapi.dog/api/v2/breeds',
  gato: 'https://catfact.ninja/breeds?limit=100',
});

const RAZAS_RESPALDO = Object.freeze({
  perro: [
    'Beagle',
    'Bulldog Francés',
    'Chihuahua',
    'Golden Retriever',
    'Husky Siberiano',
    'Labrador Retriever',
    'Pastor Alemán',
    'Poodle',
  ],
  gato: [
    'Angora',
    'Bengalí',
    'British Shorthair',
    'Maine Coon',
    'Persa',
    'Siamés',
  ],
});

const DURACION_CACHE_MS = 60 * 60 * 1000;
const TIEMPO_LIMITE_MS = 15000;
const MAX_PAGINAS = 20;
const TAMANO_LOTE_PAGINAS = 3;
const TAMANO_PAGINA_PERROS = 1000;
const cache = new Map();

function claveNormalizada(nombre) {
  return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

function normalizarRazas(respuesta) {
  if (!Array.isArray(respuesta)) return [];
  const unicas = new Map();
  for (const elemento of respuesta) {
    const nombre = typeof elemento === 'string'
      ? elemento
      : elemento?.name ?? elemento?.breed ?? elemento?.attributes?.name;
    if (typeof nombre !== 'string') continue;
    const limpio = nombre.trim();
    if (!limpio || limpio.length > 200) continue;
    const clave = claveNormalizada(limpio);
    if (!unicas.has(clave)) unicas.set(clave, limpio);
  }
  return [...unicas.values()].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
}

function resultadoRespaldo(especie, razon) {
  return {
    especie,
    razas: [...RAZAS_RESPALDO[especie]],
    origen: 'respaldo',
    ...(razon ? { motivo: razon } : {}),
  };
}

async function pedirJson(url, signal) {
  const respuesta = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!respuesta.ok) throw new Error(`Proveedor de razas respondió HTTP ${respuesta.status}`);
  return respuesta.json();
}

function validarNumeroPaginas(totalPaginas) {
  if (!Number.isInteger(totalPaginas) || totalPaginas < 1 || totalPaginas > MAX_PAGINAS) {
    throw new Error('La respuesta de razas incluye paginación no válida');
  }
  return totalPaginas;
}

async function obtenerRazasGato(signal) {
  const primera = await pedirJson(ENDPOINTS.gato, signal);
  if (!Array.isArray(primera?.data)) throw new Error('Cat Fact devolvió un catálogo no válido');

  const totalPaginas = validarNumeroPaginas(primera.last_page);
  const paginas = [primera];
  for (let inicio = 2; inicio <= totalPaginas; inicio += TAMANO_LOTE_PAGINAS) {
    const numeros = Array.from(
      { length: Math.min(TAMANO_LOTE_PAGINAS, totalPaginas - inicio + 1) },
      (_, indice) => inicio + indice,
    );
    const lote = await Promise.all(numeros.map(async (numero) => {
      const url = new URL(ENDPOINTS.gato);
      url.searchParams.set('page', String(numero));
      return pedirJson(url.toString(), signal);
    }));
    paginas.push(...lote);
  }

  return normalizarRazas(paginas.flatMap((pagina) => pagina.data.map((elemento) => elemento?.breed)));
}

async function obtenerRazasPerro(signal) {
  const primeraUrl = new URL(ENDPOINTS.perro);
  primeraUrl.searchParams.set('page[number]', '1');
  primeraUrl.searchParams.set('page[size]', String(TAMANO_PAGINA_PERROS));
  const primera = await pedirJson(primeraUrl.toString(), signal);
  if (!Array.isArray(primera?.data)) throw new Error('Dog API devolvió un catálogo no válido');

  const paginacion = primera.meta?.pagination;
  if (!Number.isInteger(paginacion?.current) || paginacion.current !== 1) {
    throw new Error('Dog API devolvió una página inicial no válida');
  }
  const paginasInferidas = Number.isInteger(paginacion?.records)
    && paginacion.records <= primera.data.length
    ? 1
    : null;
  const totalPaginas = validarNumeroPaginas(Number.isInteger(paginacion?.last)
    ? paginacion.last
    : paginasInferidas);

  const paginas = [primera];
  for (let inicio = 2; inicio <= totalPaginas; inicio += TAMANO_LOTE_PAGINAS) {
    const numeros = Array.from(
      { length: Math.min(TAMANO_LOTE_PAGINAS, totalPaginas - inicio + 1) },
      (_, indice) => inicio + indice,
    );
    const lote = await Promise.all(numeros.map(async (numero) => {
      const url = new URL(ENDPOINTS.perro);
      url.searchParams.set('page[number]', String(numero));
      url.searchParams.set('page[size]', String(TAMANO_PAGINA_PERROS));
      const pagina = await pedirJson(url.toString(), signal);
      const actual = pagina?.meta?.pagination?.current;
      const ultima = pagina?.meta?.pagination?.last;
      if (!Array.isArray(pagina?.data) || actual !== numero || ultima !== totalPaginas) {
        throw new Error('Dog API devolvió una página no válida');
      }
      return pagina;
    }));
    paginas.push(...lote);
  }

  return normalizarRazas(paginas.flatMap((pagina) => pagina.data.map((elemento) => elemento?.attributes?.name)));
}

async function listarPorEspecie(especie) {
  const ahora = Date.now();
  const entrada = cache.get(especie);
  if (entrada && entrada.expira > ahora) return { ...entrada.resultado, razas: [...entrada.resultado.razas] };

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_LIMITE_MS);
  try {
    const razas = especie === 'perro'
      ? await obtenerRazasPerro(controlador.signal)
      : await obtenerRazasGato(controlador.signal);
    if (razas.length === 0) throw new Error('El proveedor devolvió un catálogo vacío');
    const resultado = { especie, razas, origen: 'api' };
    cache.set(especie, { resultado, expira: Date.now() + DURACION_CACHE_MS });
    return { ...resultado, razas: [...razas] };
  } catch (error) {
    logger.error({
      event: 'razas.proveedor_fallback',
      especie,
      causa: error instanceof Error ? error.message : String(error),
    }, 'No se pudo cargar el catálogo externo de razas');
    // No se cachea el fallback: el botón «Reintentar» debe volver a consultar el proveedor.
    return resultadoRespaldo(especie, 'proveedor_no_disponible');
  } finally {
    clearTimeout(temporizador);
  }
}

function limpiarCache() {
  cache.clear();
}

export {
  ENDPOINTS,
  RAZAS_RESPALDO,
  listarPorEspecie,
  normalizarRazas,
  limpiarCache,
};
export default { listarPorEspecie };
