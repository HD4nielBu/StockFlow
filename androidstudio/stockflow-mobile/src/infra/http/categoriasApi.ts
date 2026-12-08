import { apiRequest, jsonBody } from './apiClient';

/** CategoriaResponse del backend (sin campo version: StockFlow no usa bloqueo optimista). */
export type CategoriaDto = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
};
/** CrearCategoriaRequest: la categoría nace activa, el POST no lleva activo. */
export type CrearCategoriaDto = { codigo: string; nombre: string; descripcion: string | null };
/** ActualizarCategoriaRequest: el PUT exige activo. */
export type ActualizarCategoriaDto = CrearCategoriaDto & { activo: boolean };

/** Contrato REST de /api/categorias (CategoriaController). */
export const categoriasApi = {
  listar: () => apiRequest<CategoriaDto[]>('/categorias'),
  obtener: (id: number) => apiRequest<CategoriaDto>(`/categorias/${id}`),
  crear: (datos: CrearCategoriaDto) =>
    apiRequest<CategoriaDto>('/categorias', { method: 'POST', ...jsonBody(datos) }),
  editar: (id: number, datos: ActualizarCategoriaDto) =>
    apiRequest<CategoriaDto>(`/categorias/${id}`, { method: 'PUT', ...jsonBody(datos) }),
  eliminar: (id: number) => apiRequest<void>(`/categorias/${id}`, { method: 'DELETE' }),
};
