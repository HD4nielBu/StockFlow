import type { Categoria, Producto, UnidadMedida } from '../models/inventario';

/** Reglas puras: se prueban sin Android ni base de datos. */

/** Lo que escribe el usuario: los números llegan como texto desde TextInput. */
export type ProductoFormValue = {
  categoriaId: number | null;
  codigo: string;
  nombre: string;
  unidadMedida: UnidadMedida;
  stockMinimoDefault: string;
  precioReferencial: string;
};

/** Lo que el formulario entrega al padre: mismo contrato que CrearProductoRequest del backend. */
export type ProductoNuevo = {
  categoriaId: number;
  codigo: string;
  nombre: string;
  unidadMedida: UnidadMedida;
  stockMinimoDefault: number;
  precioReferencial: number | null;
};

export type ProductoFormErrores = Partial<Record<keyof ProductoFormValue, string>>;

const CODIGO = /^[A-Z0-9-]+$/;
const PRECIO = /^\d{1,10}(\.\d{1,2})?$/; // NUMERIC(12,2): hasta 10 enteros y 2 decimales

/** Igual que Producto.normalizarCodigo en Java: sin espacios y en mayúsculas. */
export const normalizarCodigo = (codigo: string): string => codigo.trim().toUpperCase();

/**
 * otros: los demás productos, para avisar de un código repetido (al editar no se incluye el propio).
 * categoriaActualId: al editar, la categoría que el producto ya tenía.
 */
export type ContextoProducto = {
  otros?: readonly Pick<Producto, 'codigo'>[];
  categoriaActualId?: number;
};

export function validarProducto(
  entrada: ProductoFormValue,
  categorias: readonly Categoria[],
  { otros = [], categoriaActualId }: ContextoProducto = {},
): ProductoFormErrores {
  const errores: ProductoFormErrores = {};

  const categoria = categorias.find((c) => c.id === entrada.categoriaId);
  if (!categoria) {
    errores.categoriaId = 'Selecciona una categoría de la lista.';
  } else if (!categoria.activo && categoria.id !== categoriaActualId) {
    // ProductoService responde 422 si un producto ENTRA en una categoría inactiva;
    // si ya estaba en ella, puede seguir editándose
    errores.categoriaId = 'La categoría está inactiva y no admite productos nuevos.';
  }

  const codigo = normalizarCodigo(entrada.codigo);
  if (!codigo) errores.codigo = 'RN-06: el código es obligatorio. Ejemplo: PRD-OFI-003.';
  else if (codigo.length > 40) errores.codigo = 'El código admite máximo 40 caracteres.';
  else if (!CODIGO.test(codigo)) errores.codigo = 'Solo letras, números y guiones. Ejemplo: PRD-OFI-003.';
  // RN-06 en el estado local; en el backend lo protegen uq_producto_codigo y el 409
  else if (otros.some((p) => p.codigo === codigo)) errores.codigo = `RN-06: ya existe un producto con el código ${codigo}.`;

  const nombre = entrada.nombre.trim();
  if (nombre.length < 2) errores.nombre = 'El nombre debe contener al menos 2 caracteres.';
  else if (nombre.length > 140) errores.nombre = 'El nombre admite máximo 140 caracteres.';

  if (!/^\d+$/.test(entrada.stockMinimoDefault.trim())) {
    errores.stockMinimoDefault = 'RN-07: el stock mínimo es un entero mayor o igual a 0.';
  }

  const precio = entrada.precioReferencial.trim();
  if (precio !== '' && !PRECIO.test(precio)) {
    errores.precioReferencial = 'Precio no negativo con hasta 2 decimales. Ejemplo: 12.50.';
  }
  return errores;
}

/** Mismos campos que ActualizarCategoriaRequest: el alta y la edición comparten formulario. */
export type CategoriaFormValue = { codigo: string; nombre: string; descripcion: string; activo: boolean };
export type CategoriaFormErrores = Partial<Record<'codigo' | 'nombre' | 'descripcion', string>>;

/** otras: las demás categorías (al editar no se incluye la propia). */
export function validarCategoria(
  entrada: CategoriaFormValue,
  otras: readonly Pick<Categoria, 'codigo' | 'nombre'>[],
): CategoriaFormErrores {
  const errores: CategoriaFormErrores = {};

  const codigo = normalizarCodigo(entrada.codigo);
  if (!codigo) errores.codigo = 'El código es obligatorio. Ejemplo: CAT-HER.';
  else if (codigo.length > 30) errores.codigo = 'El código admite máximo 30 caracteres.';
  else if (!CODIGO.test(codigo)) errores.codigo = 'Solo letras, números y guiones. Ejemplo: CAT-HER.';
  // Aquí sí se puede: el estado local conoce todas las categorías (en el backend, 409)
  else if (otras.some((c) => c.codigo === codigo)) errores.codigo = `Ya existe una categoría con el código ${codigo}.`;

  const nombre = entrada.nombre.trim();
  if (!nombre) errores.nombre = 'El nombre es obligatorio.';
  else if (nombre.length > 100) errores.nombre = 'El nombre admite máximo 100 caracteres.';
  else if (otras.some((c) => c.nombre === nombre)) errores.nombre = `Ya existe una categoría llamada ${nombre}.`;

  if (entrada.descripcion.trim().length > 1000) {
    errores.descripcion = 'La descripción admite máximo 1000 caracteres.';
  }
  return errores;
}

/** Producto guardado → texto del formulario, para editarlo. */
export function aProductoFormValue(producto: Producto): ProductoFormValue {
  return {
    categoriaId: producto.categoriaId,
    codigo: producto.codigo,
    nombre: producto.nombre,
    unidadMedida: producto.unidadMedida,
    stockMinimoDefault: String(producto.stockMinimoDefault),
    precioReferencial: producto.precioReferencial === null ? '' : String(producto.precioReferencial),
  };
}

/** Convierte el texto ya validado en el contrato que se enviará a Spring Boot. */
export function aProductoNuevo(entrada: ProductoFormValue): ProductoNuevo {
  const precio = entrada.precioReferencial.trim();
  return {
    categoriaId: entrada.categoriaId as number,
    codigo: normalizarCodigo(entrada.codigo),
    nombre: entrada.nombre.trim(),
    unidadMedida: entrada.unidadMedida,
    stockMinimoDefault: Number(entrada.stockMinimoDefault.trim()),
    precioReferencial: precio === '' ? null : Number(precio),
  };
}
