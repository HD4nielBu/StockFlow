import { useMemo } from 'react';
import { puedeEliminarCategoria } from '../domain/inventarioRules';
import { useInventario } from '../state/InventarioContext';

/** Hook de presentación: indicadores derivados del estado; no cambia el dominio ni consulta la red. */
export function useInventarioStats() {
  const { categorias, productos } = useInventario();
  return useMemo(() => ({
    categorias: categorias.length,
    productos: productos.length,
    // Sin productos = la que se podría eliminar (misma regla del dominio)
    categoriasSinProductos: categorias.filter((c) => puedeEliminarCategoria(c.id, productos)).length,
  }), [categorias, productos]);
}
