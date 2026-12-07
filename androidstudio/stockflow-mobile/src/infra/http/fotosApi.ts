import { File, Paths } from 'expo-file-system';
import { tokenStorage } from '../../security/tokenStorage';
import { apiRequest, apiUrl, cargarApiUrl } from './apiClient';

/** Respuesta de POST /api/productos/{id}/foto. */
export type FotoSubida = { filename: string; size: number; productoId: number };

/**
 * Guía 13: multipart/form-data. Desde el SDK 58 el fetch global es expo/fetch, que NO acepta la parte
 * clásica {uri, name, type} de React Native («Unsupported FormDataPart implementation»): se envía un
 * File de expo-file-system (nombre y tipo salen de la extensión del archivo). No fijar Content-Type a mano.
 */
export const fotosApi = {
  subir(productoId: number, uri: string) {
    const formulario = new FormData();
    formulario.append('foto', new File(uri));
    // Bearer, errores del backend (400/404/413) y 401 → login: todo lo resuelve apiRequest
    return apiRequest<FotoSubida>(`/productos/${productoId}/foto`, { method: 'POST', body: formulario }, 30000);
  },
  /**
   * Descarga la foto del servidor a la caché del teléfono y devuelve su File, o null si no tiene (404).
   * <Image> de React Native no envía la cabecera Authorization en Android (se comprobó: 401), por eso
   * se descarga con el Bearer. Nombre único por descarga: tras reemplazarla nunca se ve la vieja.
   */
  async descargar(productoId: number): Promise<File | null> {
    await cargarApiUrl();
    const token = await tokenStorage.leer().catch(() => null);
    const destino = new File(Paths.cache, `foto_producto_${productoId}_${Date.now()}`);
    try {
      return await File.downloadFileAsync(`${apiUrl()}/productos/${productoId}/foto`, destino, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        idempotent: true,
      });
    } catch (e) {
      if (e instanceof Error && e.message.includes('404')) return null; // el producto no tiene foto
      throw new Error(`No se pudo descargar la foto: ${e instanceof Error ? e.message : String(e)}`);
    }
  },
};
