import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ENDPOINTS,
  listarPorEspecie,
  limpiarCache,
  normalizarRazas,
  RAZAS_RESPALDO,
} from '../../../app/services/raza.service.js';

const respuestaJson = (payload) => ({ ok: true, json: async () => payload });

describe('servicio de catálogo de razas', () => {
  beforeEach(() => {
    limpiarCache();
  });

  afterEach(() => {
    limpiarCache();
    vi.unstubAllGlobals();
  });

  it('normaliza nombres, elimina duplicados sin distinguir mayúsculas/acentos y ordena alfabéticamente', () => {
    expect(normalizarRazas([
      ' siamés ',
      'Beagle',
      'SIAMES',
      '',
      null,
      { name: 'akita' },
      { breed: 'Maine Coon' },
      { attributes: { name: 'Golden Retriever' } },
    ])).toEqual(['akita', 'Beagle', 'Golden Retriever', 'Maine Coon', 'siamés']);
  });

  it('consulta Cat Fact, extrae data[].breed y mantiene solo razas únicas ordenadas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaJson({
      data: [
        { breed: 'Siamese', country: 'Thailand' },
        { breed: 'Abyssinian', country: 'Ethiopia' },
        { breed: 'siamese', country: 'Thailand' },
        { breed: ' Persian ', country: 'Iran' },
      ],
      last_page: 1,
      total: 3,
    }));
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await listarPorEspecie('gato');

    expect(ENDPOINTS.gato).toBe('https://catfact.ninja/breeds?limit=100');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe(ENDPOINTS.gato);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Accept: 'application/json' });
    expect(resultado).toEqual({ especie: 'gato', razas: ['Abyssinian', 'Persian', 'Siamese'], origen: 'api' });
  });

  it('consulta Dog API con page[size]=1000 y recorre cualquier página adicional', async () => {
    const fetchMock = vi.fn(async (valorUrl) => {
      const url = new URL(String(valorUrl));
      const numero = Number(url.searchParams.get('page[number]'));
      expect(url.searchParams.get('page[size]')).toBe('1000');
      if (numero === 1) {
        return respuestaJson({
          data: [
            { attributes: { name: 'Beagle' } },
            { attributes: { name: 'Akita' } },
          ],
          meta: { pagination: { current: 1, next: 2, last: 2, records: 4 } },
        });
      }
      if (numero === 2) {
        return respuestaJson({
          data: [
            { attributes: { name: 'akita' } },
            { attributes: { name: 'Corgi' } },
          ],
          meta: { pagination: { current: 2, next: null, last: 2, records: 4 } },
        });
      }
      throw new Error(`Página inesperada: ${numero}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await listarPorEspecie('perro');

    expect(ENDPOINTS.perro).toBe('https://dogapi.dog/api/v2/breeds');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(resultado).toEqual({ especie: 'perro', razas: ['Akita', 'Beagle', 'Corgi'], origen: 'api' });
  });

  it('acepta una respuesta Dog API de una sola página cuando last se omite y records ya están completos', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaJson({
      data: [{ attributes: { name: 'Beagle' } }, { attributes: { name: 'Akita' } }],
      meta: { pagination: { current: 1, records: 2 } },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await listarPorEspecie('perro');

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(resultado).toEqual({ especie: 'perro', razas: ['Akita', 'Beagle'], origen: 'api' });
  });

  it('usa catálogo de respaldo por especie cuando el proveedor responde con error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    const resultado = await listarPorEspecie('perro');

    expect(resultado).toMatchObject({ especie: 'perro', origen: 'respaldo', motivo: 'proveedor_no_disponible' });
    expect(resultado.razas).toEqual(RAZAS_RESPALDO.perro);
  });

  it('vuelve a consultar al proveedor tras un fallback en vez de cachear el error', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce(respuestaJson({
        data: [{ attributes: { name: 'Beagle' } }],
        meta: { pagination: { current: 1, records: 1 } },
      }));
    vi.stubGlobal('fetch', fetchMock);

    const primero = await listarPorEspecie('perro');
    const segundo = await listarPorEspecie('perro');

    expect(primero.origen).toBe('respaldo');
    expect(segundo).toEqual({ especie: 'perro', razas: ['Beagle'], origen: 'api' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('usa catálogo de respaldo cuando la respuesta del proveedor está mal formada o vacía', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaJson({ data: [], last_page: 1 })));

    const resultado = await listarPorEspecie('gato');

    expect(resultado.origen).toBe('respaldo');
    expect(resultado.razas).toEqual(RAZAS_RESPALDO.gato);
  });

  it('usa respaldo para perros si la paginación de la API es inesperada', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaJson({
      data: [{ attributes: { name: 'Akita' } }],
      meta: { pagination: { current: 1, next: null, last: 999, records: 1 } },
    })));

    const resultado = await listarPorEspecie('perro');

    expect(resultado).toMatchObject({ especie: 'perro', origen: 'respaldo' });
    expect(resultado.razas).toEqual(RAZAS_RESPALDO.perro);
  });
});
