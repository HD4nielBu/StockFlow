import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { alPerderSesion, apiRequest, jsonBody, cargarApiUrl } from '../infra/http/apiClient';
import { tokenStorage } from '../security/tokenStorage';

type LoginResponse = { accessToken: string; tokenType: string; expiresIn: number; username: string; roles: string[] };
export type Sesion = { usuario: string; roles: string[] };

type AuthValor = {
  token: string | null;
  sesion: Sesion | null;
  cargando: boolean;
  aviso: string | null;
  login: (usuario: string, contrasena: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValor | null>(null);

/** Lee usuario y roles del payload del JWT. Solo para MOSTRARLOS: quien valida la firma es el backend. */
function leerSesion(token: string | null): Sesion | null {
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
    return { usuario: String(payload.sub), roles: Array.isArray(payload.roles) ? payload.roles : [] };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    // Al abrir la app: ¿quedó una sesión guardada?
    cargarApiUrl()
      .then(() => tokenStorage.leer())
      .then(setToken)
      .catch(() => setToken(null)) // si el almacén nativo falla, se pide login otra vez
      .finally(() => setCargando(false));
    // Un 401 con token (vencido o inválido): apiClient ya lo borró; aquí se cierra la sesión en pantalla.
    return alPerderSesion(() => {
      setToken(null);
      setAviso('Tu sesión venció o el token no es válido. Vuelve a iniciar sesión.');
    });
  }, []);

  const login = useCallback(async (usuario: string, contrasena: string) => {
    const respuesta = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      ...jsonBody({ username: usuario.trim(), password: contrasena }),
    });
    await tokenStorage.guardar(respuesta.accessToken);
    setAviso(null);
    setToken(respuesta.accessToken);
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.borrar();
    setAviso(null);
    setToken(null);
  }, []);

  const valor = useMemo(
    () => ({ token, sesion: leerSesion(token), cargando, aviso, login, logout }),
    [token, cargando, aviso, login, logout],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValor {
  const valor = useContext(AuthContext);
  if (!valor) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return valor;
}
