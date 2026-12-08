import { useCallback, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { categoriasApi, type CategoriaDto } from '../../../infra/http/categoriasApi';
import { productosApi, type ProductoDto } from '../../../infra/http/productosApi';
import { PALETTE } from '../../../theme/palette';

/** Ruta /remoto/productos : GET /api/productos (y categorías para mostrar el nombre del padre). */
export default function ProductosRemotosScreen() {
  const router = useRouter();
  const [productos, setProductos] = useState<ProductoDto[]>([]);
  const [categorias, setCategorias] = useState<CategoriaDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [p, c] = await Promise.all([productosApi.listar(), categoriasApi.listar()]);
      setProductos(p);
      setCategorias(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

  const nombreCategoria = (id: number) => categorias.find((c) => c.id === id)?.nombre ?? `categoría ${id}`;

  return (
    <FlatList
      contentContainerStyle={styles.contenido}
      data={productos}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <Text style={styles.titulo}>Productos en PostgreSQL</Text>
          <Link href="/remoto/productos/nuevo" asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>+ Nuevo producto REMOTO</Text>
            </Pressable>
          </Link>
          <Pressable onPress={() => void cargar()} style={styles.secundario} accessibilityRole="button">
            <Text style={styles.secundarioTexto}>↻ Recargar lista</Text>
          </Pressable>
          {cargando && <ActivityIndicator size="large" />}
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.tarjeta}
          accessibilityRole="button"
          accessibilityLabel={`Ver producto remoto ${item.codigo}`}
          onPress={() => router.push({ pathname: '/remoto/productos/[id]', params: { id: String(item.id) } })}
        >
          <Text style={styles.nombre}>{item.nombre}</Text>
          <Text style={styles.dato}>{item.codigo} · {nombreCategoria(item.categoriaId)} · id {item.id}</Text>
        </Pressable>
      )}
      ListEmptyComponent={!cargando && !error ? <Text style={styles.dato}>No hay productos en la base.</Text> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 45 },
  titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 15, marginTop: 15 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  secundario: { backgroundColor: PALETTE.acentoClaro, borderRadius: 12, padding: 13, marginVertical: 10 },
  secundarioTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
  error: { color: '#B42318', marginVertical: 10, lineHeight: 21 },
  tarjeta: { backgroundColor: PALETTE.superficie, borderWidth: 1, borderColor: PALETTE.borde,
    padding: 16, marginVertical: 6, borderRadius: 12 },
  nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800', marginBottom: 6 },
  dato: { color: PALETTE.secundario },
});
