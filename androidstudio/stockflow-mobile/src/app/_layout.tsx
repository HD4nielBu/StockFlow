import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../state/AuthContext';
import { InventarioProvider } from '../state/InventarioContext';
import { ENCABEZADO } from '../theme/encabezado';

/** Navegación tipo pila (Stack), estado local (InventarioProvider) y sesión (AuthProvider, Guía 11). */
export default function RootLayout() {
  return (
    <AuthProvider>
    <InventarioProvider>
      <StatusBar style="light" />
      <Stack screenOptions={ENCABEZADO}>
        <Stack.Screen name="index" options={{ title: 'StockFlow' }} />
        <Stack.Screen name="categorias/index" options={{ title: 'Categorías' }} />
        <Stack.Screen name="categorias/[id]" options={{ title: 'Detalle de la categoría' }} />
        <Stack.Screen name="categorias/nuevo" options={{ title: 'Nueva categoría' }} />
        <Stack.Screen name="categorias/editar/[id]" options={{ title: 'Editar categoría' }} />
        <Stack.Screen name="productos/index" options={{ title: 'Productos' }} />
        <Stack.Screen name="productos/[id]" options={{ title: 'Detalle del producto' }} />
        <Stack.Screen name="productos/nuevo" options={{ title: 'Nuevo producto' }} />
        <Stack.Screen name="productos/editar/[id]" options={{ title: 'Editar producto' }} />
        {/* Área protegida: su propia pila y la guarda de sesión viven en remoto/_layout.tsx */}
        <Stack.Screen name="remoto" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="diagnostico" options={{ title: 'Diagnóstico API' }} />
        <Stack.Screen name="ayuda" options={{ title: 'Acerca de la práctica' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Ruta desconocida' }} />
      </Stack>
    </InventarioProvider>
    </AuthProvider>
  );
}
