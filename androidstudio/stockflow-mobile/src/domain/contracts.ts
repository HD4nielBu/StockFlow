import type { Categoria, Producto } from '../models/inventario';

/**
 * Puerto de repositorio: QUÉ datos puede pedir la app, no CÓMO.
 * No depende de fetch, Expo, PostgreSQL ni Android. En la Guía 09 otra implementación
 * lo cumplirá con GET /api/categorias y GET /api/productos.
 */
export interface InventarioRepository {
  listarCategorias(): Promise<Categoria[]>;
  buscarCategoria(id: number): Promise<Categoria | null>;
  listarProductos(categoriaId?: number): Promise<Producto[]>;
}
