import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { ProductoForm } from '../../../../components/ProductoForm';
import { aProductoFormValue, type ProductoNuevo } from '../../../../domain/validaciones';
import { categoriasApi, type CategoriaDto } from '../../../../infra/http/categoriasApi';
import { productosApi, type ProductoDto } from '../../../../infra/http/productosApi';
import { volver } from '../../../../utils/navegacion';
import { leerIdPositivo } from '../../../../utils/routeParams';

/** Ruta /remoto/productos/editar/[id] : precarga producto y categorías; PUT /api/productos/{id}. */
export default function EditarProductoRemotoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const idNumerico = leerIdPositivo(id);
  const [producto, setProducto] = useState<ProductoDto | null>(null);
  const [categorias, setCategorias] = useState<CategoriaDto[]>([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!idNumerico) { setError('El ID de la ruta no es válido.'); return; }
    let vivo = true;
    Promise.all([productosApi.obtener(idNumerico), categoriasApi.listar()])
      .then(([p, c]) => { if (vivo) { setProducto(p); setCategorias(c); } })
      .catch((e) => { if (vivo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
    return () => { vivo = false; };
  }, [idNumerico]);

  async function guardar(valor: ProductoNuevo) {
    if (!producto || guardando) return;
    setGuardando(true);
    try {
      // El formulario no edita descripción ni estado: se envían los que tenía (el PUT los exige)
      await productosApi.editar(producto.id, { ...valor, descripcion: producto.descripcion, activo: producto.activo });
      volver(router, { pathname: '/remoto/productos/[id]', params: { id: String(producto.id) } });
    } catch (e) {
      Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setGuardando(false);
    }
  }

  if (error) return <View style={styles.centro}><Text accessibilityRole="alert" style={styles.error}>{error}</Text></View>;
  if (!producto) return <View style={styles.centro}><ActivityIndicator size="large" /></View>;
  return (
    <ProductoForm
      categorias={categorias}
      contexto={{ categoriaActualId: producto.categoriaId }}
      valorInicial={aProductoFormValue(producto)}
      ocupado={guardando}
      textoBoton="Guardar cambios en PostgreSQL"
      alGuardar={(v) => void guardar(v)}
    />
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, padding: 20, justifyContent: 'center' },
  error: { color: '#B42318', textAlign: 'center', lineHeight: 22 },
});
