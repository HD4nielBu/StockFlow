/**
 * Normaliza la URL del servidor que escribe el usuario: exige http(s)://host, quita espacios y la barra final
 * y agrega /api si falta. Devuelve null si no sirve.
 */
export function normalizarUrlApi(texto: string): string | null {
  let url = texto.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/:]+(:\d{1,5})?(\/[^\s]*)?$/i.test(url)) return null;
  if (!/\/api$/i.test(url)) url += '/api';
  return url;
}
