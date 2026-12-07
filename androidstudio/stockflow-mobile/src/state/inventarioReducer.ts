import { CATEGORIAS, PRODUCTOS } from '../data/demoData';
import { categoriaExiste, codigoOcupado, puedeEliminarCategoria } from '../domain/inventarioRules';
import type { Categoria, Producto } from '../models/inventario';

export type InventarioState = { categorias: Categoria[]; productos: Producto[] };

export type InventarioAction =
  | { type: 'CATEGORIA_CREAR'; payload: Categoria }
  | { type: 'CATEGORIA_EDITAR'; payload: Categoria }
  | { type: 'CATEGORIA_ELIMINAR'; id: number }
  | { type: 'PRODUCTO_CREAR'; payload: Producto }
  | { type: 'PRODUCTO_EDITAR'; payload: Producto }
  | { type: 'PRODUCTO_ELIMINAR'; id: number };

export const initialInventarioState: InventarioState = {
  categorias: [...CATEGORIAS],
  productos: [...PRODUCTOS],
};

/** No modificamos el arreglo original: React requiere inmutabilidad. */
export function inventarioReducer(state: InventarioState, action: InventarioAction): InventarioState {
  switch (action.type) {
    case 'CATEGORIA_CREAR':
      if (state.categorias.some((c) => c.id === action.payload.id)) return state;
      if (codigoOcupado(action.payload.codigo, state.categorias)) return state;
      return { ...state, categorias: [...state.categorias, action.payload] };
    case 'CATEGORIA_EDITAR':
      if (codigoOcupado(action.payload.codigo, state.categorias, action.payload.id)) return state;
      return {
        ...state,
        categorias: state.categorias.map((c) => (c.id === action.payload.id ? action.payload : c)),
      };
    case 'CATEGORIA_ELIMINAR':
      // Regla 1:N (ADR-004): con productos asociados no se borra; el backend respondería 409
      if (!puedeEliminarCategoria(action.id, state.productos)) return state;
      return { ...state, categorias: state.categorias.filter((c) => c.id !== action.id) };
    case 'PRODUCTO_CREAR':
      // FK conceptual: la categoría debe existir. RN-06: código único
      if (!categoriaExiste(action.payload.categoriaId, state.categorias)) return state;
      if (state.productos.some((p) => p.id === action.payload.id)) return state;
      if (codigoOcupado(action.payload.codigo, state.productos)) return state;
      return { ...state, productos: [...state.productos, action.payload] };
    case 'PRODUCTO_EDITAR':
      if (!categoriaExiste(action.payload.categoriaId, state.categorias)) return state;
      if (codigoOcupado(action.payload.codigo, state.productos, action.payload.id)) return state;
      return {
        ...state,
        productos: state.productos.map((p) => (p.id === action.payload.id ? action.payload : p)),
      };
    case 'PRODUCTO_ELIMINAR':
      return { ...state, productos: state.productos.filter((p) => p.id !== action.id) };
  }
}

export const siguienteId = (registros: readonly { id: number }[]): number =>
  Math.max(0, ...registros.map((r) => r.id)) + 1;
