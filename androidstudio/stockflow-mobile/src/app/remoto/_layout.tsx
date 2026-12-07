import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../state/AuthContext';
import { ENCABEZADO } from '../../theme/encabezado';

/** Guarda de navegación: TODO lo que cuelga de /remoto exige sesión. */
export default function RemotoLayout() {
  const { token, cargando } = useAuth();
  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  if (!token) return <Redirect href="/login" />;
  return (
    <Stack screenOptions={ENCABEZADO}>
      <Stack.Screen name="index" options={{ title: 'Datos persistidos' }} />
      <Stack.Screen name="categorias/index" options={{ title: 'Categorías (API)' }} />
      <Stack.Screen name="categorias/[id]" options={{ title: 'Categoría (API)' }} />
      <Stack.Screen name="categorias/nuevo" options={{ title: 'Nueva categoría (API)' }} />
      <Stack.Screen name="categorias/editar/[id]" options={{ title: 'Editar categoría (API)' }} />
      <Stack.Screen name="productos/index" options={{ title: 'Productos (API)' }} />
      <Stack.Screen name="productos/[id]" options={{ title: 'Producto (API)' }} />
      <Stack.Screen name="productos/nuevo" options={{ title: 'Nuevo producto (API)' }} />
      <Stack.Screen name="productos/editar/[id]" options={{ title: 'Editar producto (API)' }} />
      <Stack.Screen name="offline" options={{ title: 'Sin conexión (SQLite)' }} />
      <Stack.Screen name="offline/[id]" options={{ title: 'Editar sin conexión' }} />
      <Stack.Screen name="fotos" options={{ title: 'Cámara y fotos' }} />
    </Stack>
  );
}
