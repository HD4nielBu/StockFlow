import type { Producto } from '../../models/inventario';
import type { ProductoNuevo } from '../../domain/validaciones';
import { apiRequest, jsonBody } from './apiClient';

/** ProductoResponse del backend: mismos campos que el modelo móvil (sin version). */
export type ProductoDto = Producto;
/** CrearProductoRequest: nace activo; descripción opcional. */
export type CrearProductoDto = ProductoNuevo & { descripcion: string | null };
/** ActualizarProductoRequest: el PUT exige unidad, stock mínimo y activo. */
export type ActualizarProductoDto = CrearProductoDto & { activo: boolean };

/** Contrato REST de /api/productos (ProductoController). */
export const productosApi = {
  listar: () => apiRequest<ProductoDto[]>('/productos'),
  /** Relación 1:N resuelta por el servidor (404 si la categoría no existe). */
  listarPorCategoria: (categoriaId: number) => apiRequest<ProductoDto[]>(`/productos/categoria/${categoriaId}`),
  obtener: (id: number) => apiRequest<ProductoDto>(`/productos/${id}`),
  crear: (datos: CrearProductoDto) =>
    apiRequest<ProductoDto>('/productos', { method: 'POST', ...jsonBody(datos) }),
  editar: (id: number, datos: ActualizarProductoDto) =>
    apiRequest<ProductoDto>(`/productos/${id}`, { method: 'PUT', ...jsonBody(datos) }),
  eliminar: (id: number) => apiRequest<void>(`/productos/${id}`, { method: 'DELETE' }),
};
