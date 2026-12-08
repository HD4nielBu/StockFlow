import { describe, expect, it } from 'vitest';
import { CATEGORIAS, PRODUCTOS } from '../src/data/demoData';
import { cambiosEnServidor, categoriaExiste, codigoOcupado, productosDe, puedeEliminarCategoria } from '../src/domain/inventarioRules';
import { initialInventarioState, inventarioReducer, siguienteId } from '../src/state/inventarioReducer';

describe('Relación Categoría 1:N Producto', () => {
  it('Material de oficina tiene dos productos', () => expect(productosDe(1, PRODUCTOS)).toHaveLength(2));
  it('Mobiliario no tiene productos', () => expect(productosDe(5, PRODUCTOS)).toHaveLength(0));
  it('no se elimina una categoría con productos (ADR-004)', () => expect(puedeEliminarCategoria(1, PRODUCTOS)).toBe(false));
  it('sí se puede eliminar una categoría sin productos', () => expect(puedeEliminarCategoria(5, PRODUCTOS)).toBe(true));
  it('detecta un código repetido (RN-06)', () => expect(codigoOcupado('PRD-OFI-001', PRODUCTOS)).toBe(true));
  it('al editar, el propio código no cuenta como repetido', () => expect(codigoOcupado('PRD-OFI-001', PRODUCTOS, 1)).toBe(false));
  it('solo acepta categorías existentes (FK)', () => {
    expect(categoriaExiste(88, CATEGORIAS)).toBe(false);
    expect(categoriaExiste(3, CATEGORIAS)).toBe(true);
  });
  it('genera el siguiente ID local', () => expect(siguienteId(CATEGORIAS)).toBe(6));
});

describe('Reducer del inventario local', () => {
  it('no elimina una categoría con productos', () => {
    const estado = inventarioReducer(initialInventarioState, { type: 'CATEGORIA_ELIMINAR', id: 1 });
    expect(estado.categorias).toHaveLength(5);
  });
  it('sí elimina una categoría sin productos', () => {
    const estado = inventarioReducer(initialInventarioState, { type: 'CATEGORIA_ELIMINAR', id: 5 });
    expect(estado.categorias).toHaveLength(4);
  });
  it('es inmutable: devuelve un estado nuevo y no toca el anterior', () => {
    const antes = initialInventarioState;
    const copia = structuredClone(antes);
    const despues = inventarioReducer(antes, { type: 'PRODUCTO_ELIMINAR', id: 2 });
    expect(despues).not.toBe(antes);
    expect(despues.productos).toHaveLength(4);
    expect(antes).toEqual(copia);
  });
});

describe('Conflicto offline (Guía 12, opción B)', () => {
  const base = { codigo: 'CAT-LIM', nombre: 'Limpieza', descripcion: 'Insumos', activo: true };
  it('sin cambios en el servidor no hay conflicto', () => expect(cambiosEnServidor(base, { ...base })).toEqual([]));
  it('null y cadena vacía en la descripción son lo mismo', () =>
    expect(cambiosEnServidor({ ...base, descripcion: null }, { ...base, descripcion: '' })).toEqual([]));
  it('describe cada campo que otra sesión cambió', () =>
    expect(cambiosEnServidor(base, { ...base, nombre: 'Aseo', descripcion: 'Otra', activo: false }))
      .toEqual(['nombre «Limpieza» → «Aseo»', 'descripción', 'desactivada']));
});
