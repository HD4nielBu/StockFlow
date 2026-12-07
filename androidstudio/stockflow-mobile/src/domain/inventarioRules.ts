import type { Categoria, Producto } from '../models/inventario';

/** Dominio: reglas independientes de React, pantallas y HTTP. */

/** ADR-004: una categoría con productos no se elimina (el backend responde 409). */
export function puedeEliminarCategoria(categoriaId: number, productos: readonly Producto[]): boolean {
  return !productos.some((p) => p.categoriaId === categoriaId);
}

/** Código único (RN-06 en productos, uq_categoria_codigo en categorías). exceptoId: el registro que se edita. */
export function codigoOcupado(
  codigo: string,
  registros: readonly { id: number; codigo: string }[],
  exceptoId?: number,
): boolean {
  return registros.some((r) => r.codigo === codigo && r.id !== exceptoId);
}

/** FK conceptual producto.categoria_id. */
export function categoriaExiste(id: number, categorias: readonly Categoria[]): boolean {
  return categorias.some((c) => c.id === id);
}

/** Relación 1:N: los productos de una categoría. */
export function productosDe(categoriaId: number, productos: readonly Producto[]): Producto[] {
  return productos.filter((p) => p.categoriaId === categoriaId);
}

type CamposCategoria = { codigo: string; nombre: string; descripcion: string | null; activo: boolean };

/**
 * Guía 12 (conflictos sin campo version): qué cambió en el servidor desde que se descargó la copia.
 * Lista vacía = nadie la tocó y el pendiente puede enviarse.
 */
export function cambiosEnServidor(base: CamposCategoria, actual: CamposCategoria): string[] {
  const cambios: string[] = [];
  if (base.codigo !== actual.codigo) cambios.push(`código ${base.codigo} → ${actual.codigo}`);
  if (base.nombre !== actual.nombre) cambios.push(`nombre «${base.nombre}» → «${actual.nombre}»`);
  if ((base.descripcion ?? '') !== (actual.descripcion ?? '')) cambios.push('descripción');
  if (base.activo !== actual.activo) cambios.push(actual.activo ? 'reactivada' : 'desactivada');
  return cambios;
}
