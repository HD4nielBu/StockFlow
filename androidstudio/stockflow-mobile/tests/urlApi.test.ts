import { describe, expect, it } from 'vitest';
import { normalizarUrlApi } from '../src/utils/urlApi';

describe('normalizarUrlApi (servidor configurable en teléfonos reales)', () => {
  it('agrega /api y quita la barra final', () => {
    expect(normalizarUrlApi(' http://192.168.1.50:8080/ ')).toBe('http://192.168.1.50:8080/api');
  });
  it('respeta una URL que ya termina en /api', () => {
    expect(normalizarUrlApi('https://stockflow.ejemplo.com/api')).toBe('https://stockflow.ejemplo.com/api');
  });
  it('rechaza texto sin protocolo o vacío', () => {
    expect(normalizarUrlApi('192.168.1.50:8080')).toBeNull();
    expect(normalizarUrlApi('')).toBeNull();
  });
});
