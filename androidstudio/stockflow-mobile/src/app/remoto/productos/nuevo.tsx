import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { ProductoForm } from '../../../components/ProductoForm';
import type { ProductoNuevo } from '../../../domain/validaciones';
import { categoriasApi, type CategoriaDto } from '../../../infra/http/categoriasApi';
import { productosApi } from '../../../infra/http/productosApi';
import { volver } from '../../../utils/navegacion';

/** Ruta /remoto/productos/nuevo : el padre se elige de GET /api/categorias; POST /api/productos. */
export default function NuevoProductoRemotoScreen() {
  const router = useRouter();
  const [categorias, setCategorias] = useState<CategoriaDto[] | null>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vivo = true;
    categoriasApi.listar()
      .then((c) => { if (vivo) setCategorias(c); })
      .catch((e) => { if (vivo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
    return () => { vivo = false; };
  }, []);

  async function guardar(valor: ProductoNuevo) {
    if (guardando) return;
    setGuardando(true);
    try {
      await productosApi.crear({ ...valor, descripcion: null });
      volver(router, '/remoto/productos');
    } catch (e) {
      Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setGuardando(false);
    }
  }

  if (error) return <View style={styles.centro}><Text accessibilityRole="alert" style={styles.error}>{error}</Text></View>;
  if (!categorias) return <View style={styles.centro}><ActivityIndicator size="large" /></View>;
  if (categorias.length === 0) {
    return <View style={styles.centro}><Text style={styles.texto}>Primero crea una categoría REMOTA.</Text></View>;
  }
  // contexto sin "otros": el código repetido lo decide el servidor (409 RN-06)
  return (
    <ProductoForm categorias={categorias} ocupado={guardando}
      textoBoton="Guardar producto en PostgreSQL" alGuardar={(v) => void guardar(v)} />
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, padding: 20, justifyContent: 'center' },
  error: { color: '#B42318', textAlign: 'center', lineHeight: 22 },
  texto: { textAlign: 'center', lineHeight: 22 },
});
