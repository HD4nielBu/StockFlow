import * as SecureStore from 'expo-secure-store';
import { tokenStorage } from '../../security/tokenStorage';
import { normalizarUrlApi } from '../../utils/urlApi';

/** URL de fábrica desde .env (EXPO_PUBLIC_API_URL). En el emulador, 10.0.2.2 es la PC anfitriona; localhost sería Android. */
export const API_URL_POR_DEFECTO = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080/api';
const CLAVE_URL = 'stockflow_api_url';
let urlActual = API_URL_POR_DEFECTO;
let carga: Promise<void> | null = null;

/**
 * URL vigente. En un teléfono real 10.0.2.2 no existe: el usuario escribe la IP de la PC en /diagnostico
 * y queda guardada, así el mismo APK/IPA sirve en cualquier red sin recompilar.
 */
export const apiUrl = () => urlActual;

/** Recupera (una sola vez) la URL que el usuario guardó. Toda petición la espera: nunca sale con la de fábrica por carrera. */
export function cargarApiUrl(): Promise<void> {
  carga ??= SecureStore.getItemAsync(CLAVE_URL)
    .then((guardada) => { if (guardada) urlActual = guardada; })
    .catch(() => undefined);
  return carga;
}

/** Guarda la URL escrita (texto vacío = volver a la de fábrica). Devuelve la URL vigente o lanza si no es válida. */
export async function guardarApiUrl(texto: string): Promise<string> {
  await cargarApiUrl(); // que la lectura inicial no pise después lo que se guarda ahora
  if (texto.trim() === '') {
    await SecureStore.deleteItemAsync(CLAVE_URL);
    urlActual = API_URL_POR_DEFECTO;
    return urlActual;
  }
  const url = normalizarUrlApi(texto);
  if (!url) throw new Error('URL inválida: usa http://IP-DE-LA-PC:8080 (ej. http://192.168.1.50:8080)');
  await SecureStore.setItemAsync(CLAVE_URL, url);
  urlActual = url;
  return url;
}

/** El servidor RESPONDIÓ con un error (4xx/5xx) o con algo que no es JSON. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

type Oyente = () => void;
let oyentePerdidaSesion: Oyente | null = null;

/** AuthProvider se suscribe: un 401 con token significa que la sesión ya no sirve. Devuelve la baja. */
export function alPerderSesion(oyente: Oyente): () => void {
  oyentePerdidaSesion = oyente;
  return () => {
    if (oyentePerdidaSesion === oyente) oyentePerdidaSesion = null;
  };
}

/** Cliente HTTP compartido: URL base, cabeceras, Bearer (Guía 11), 10 s de espera y errores legibles. */
export async function apiRequest<T>(ruta: string, opciones: RequestInit = {}, esperaMs = 10000): Promise<T> {
  if (!ruta.startsWith('/')) throw new Error(`La ruta debe empezar con "/": ${ruta}`);
  await cargarApiUrl();
  const token = await tokenStorage.leer().catch(() => null);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), esperaMs);
  try {
    const respuesta = await fetch(`${urlActual}${ruta}`, {
      ...opciones,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opciones.headers,
      },
    });
    const texto = await respuesta.text();
    let datos: unknown = null;
    if (texto) {
      try {
        datos = JSON.parse(texto);
      } catch {
        throw new ApiError(502, `El servidor no envió JSON válido (HTTP ${respuesta.status}). Revisa la URL.`);
      }
    }
    if (respuesta.status === 401 && token) {
      // Token vencido o inválido: se borra y la guarda de /remoto lleva al login
      await tokenStorage.borrar().catch(() => undefined);
      oyentePerdidaSesion?.();
    }
    if (!respuesta.ok) {
      // ApiErrorResponse del backend: { status, error, message, path, fieldErrors }
      const detalle = datos && typeof datos === 'object' && 'message' in datos
        ? String((datos as { message: unknown }).message) : 'sin detalle';
      // 400 de Bean Validation: fieldErrors dice qué campo falló
      const campos = datos && typeof datos === 'object' && 'fieldErrors' in datos
        ? Object.entries((datos as { fieldErrors: Record<string, string> | null }).fieldErrors ?? {})
          .map(([campo, msg]) => `${campo}: ${msg}`).join('\n') : '';
      throw new ApiError(respuesta.status, `HTTP ${respuesta.status}: ${detalle}${campos ? `\n${campos}` : ''}`);
    }
    return datos as T; // Los DTO concretos se mapean en la capa de infraestructura (Guía 09).
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (__DEV__) console.warn(`[apiClient] ${opciones.method ?? 'GET'} ${ruta}:`, error); // causa real, solo en desarrollo
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`El servidor no respondió en ${esperaMs / 1000} segundos.`);
    }
    throw new Error('No se pudo conectar: revisa que el backend esté encendido, la URL y el emulador.');
  } finally {
    clearTimeout(timeout); // también cuando hubo error
  }
}

export function jsonBody(datos: unknown): RequestInit {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) };
}
