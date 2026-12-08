import * as SecureStore from 'expo-secure-store';

/** Solo el token (JWT). La contraseña NUNCA se guarda: viaja una vez, al login. */
const CLAVE = 'stockflow_access_token';

export const tokenStorage = {
  leer: () => SecureStore.getItemAsync(CLAVE),
  guardar: (token: string) => SecureStore.setItemAsync(CLAVE, token),
  borrar: () => SecureStore.deleteItemAsync(CLAVE),
};
