import { describe, expect, it } from 'vitest';
import { CATEGORIAS, PRODUCTOS } from '../src/data/demoData';
import { normalizarCodigo, validarCategoria, validarProducto, type ProductoFormValue } from '../src/domain/validaciones';

const productoValido: ProductoFormValue = {
  categoriaId: 1, codigo: 'prd-ofi-003', nombre: 'Engrapadora', unidadMedida: 'UNIDAD',
  stockMinimoDefault: '5', precioReferencial: '12.50',
};

describe('Validaciones de producto', () => {
  it('normaliza el código: sin espacios y en mayúsculas', () => expect(normalizarCodigo(' prd-ofi-003 ')).toBe('PRD-OFI-003'));
  it('acepta un formulario correcto', () => expect(validarProducto(productoValido, CATEGORIAS, { otros: PRODUCTOS })).toEqual({}));
  it('rechaza una categoría inexistente (FK)', () =>
    expect(validarProducto({ ...productoValido, categoriaId: 999 }, CATEGORIAS).categoriaId).toBeTruthy());
  it('rechaza una categoría inactiva para productos nuevos', () =>
    expect(validarProducto({ ...productoValido, categoriaId: 4 }, CATEGORIAS).categoriaId).toMatch(/inactiva/));
  it('rechaza un código repetido (RN-06)', () =>
    expect(validarProducto({ ...productoValido, codigo: 'prd-ofi-001' }, CATEGORIAS, { otros: PRODUCTOS }).codigo).toMatch(/RN-06/));
  it('rechaza caracteres no permitidos en el código', () =>
    expect(validarProducto({ ...productoValido, codigo: 'PRD OFI_3' }, CATEGORIAS).codigo).toBeTruthy());
  it('rechaza stock mínimo negativo (RN-07)', () =>
    expect(validarProducto({ ...productoValido, stockMinimoDefault: '-1' }, CATEGORIAS).stockMinimoDefault).toMatch(/RN-07/));
  it('rechaza un precio con tres decimales', () =>
    expect(validarProducto({ ...productoValido, precioReferencial: '1.999' }, CATEGORIAS).precioReferencial).toBeTruthy());
});

describe('Validaciones de categoría', () => {
  const valida = { codigo: 'cat-her', nombre: 'Herramientas', descripcion: '', activo: true };
  it('acepta una categoría correcta', () => expect(validarCategoria(valida, CATEGORIAS)).toEqual({}));
  it('rechaza un nombre repetido', () => expect(validarCategoria({ ...valida, nombre: 'Limpieza' }, CATEGORIAS).nombre).toBeTruthy());
  it('rechaza un código vacío', () => expect(validarCategoria({ ...valida, codigo: '  ' }, CATEGORIAS).codigo).toBeTruthy());
});
