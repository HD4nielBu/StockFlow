import { CATEGORIAS, PRODUCTOS } from '../../data/demoData';
import type { InventarioRepository } from '../../domain/contracts';
import type { Categoria, Producto } from '../../models/inventario';
import { productosDe } from '../../domain/inventarioRules';

/**
 * Adaptador de ejemplo: cumple el contrato leyendo los datos de demostración.
 * Devuelve siempre demoData, no el estado editado del reducer.
 */
export class InventarioLocalRepository implements InventarioRepository {
  async listarCategorias(): Promise<Categoria[]> {
    return [...CATEGORIAS];
  }

  async buscarCategoria(id: number): Promise<Categoria | null> {
    return CATEGORIAS.find((c) => c.id === id) ?? null;
  }

  async listarProductos(categoriaId?: number): Promise<Producto[]> {
    return categoriaId === undefined ? [...PRODUCTOS] : productosDe(categoriaId, PRODUCTOS);
  }
}
