import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { productosDe } from '../../domain/inventarioRules';
import { EmptyState } from '../../components/EmptyState';
import { ProductoNavegable } from '../../components/ProductoNavegable';
import { ReturnButton } from '../../components/ReturnButton';
import { useInventario } from '../../state/InventarioContext';
import { PALETTE } from '../../theme/palette';
import { volver } from '../../utils/navegacion';
import { leerIdPositivo } from '../../utils/routeParams';

/** Ruta /categorias/1, /categorias/2, etc. */
export default function DetalleCategoriaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { categorias, productos: todos, dispatch } = useInventario();
  const categoriaId = leerIdPositivo(id);
  const categoria = categorias.find((c) => c.id === categoriaId);

  if (!categoria) {
    return (
      <View style={styles.contenido}>
        <EmptyState mensaje="No se encontró la categoría solicitada o su ID no es válido." />
        <Link href="/categorias" asChild>
          <Pressable style={styles.accion} accessibilityRole="link">
            <Text style={styles.accionTexto}>Ir a la lista de categorías</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const productos = productosDe(categoria.id, todos);
  const actual = categoria; // TypeScript no conserva el narrowing dentro de los callbacks

  function confirmarEliminar() {
    if (productos.length > 0) {
      Alert.alert('No se puede eliminar',
        `Tiene ${productos.length} producto(s). Primero elimínalos o muévelos a otra categoría (ADR-004).`);
      return;
    }
    Alert.alert('Confirmación', `¿Eliminar la categoría ${actual.nombre}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'CATEGORIA_ELIMINAR', id: actual.id });
          volver(router, '/categorias');
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/categorias" />
      <Text style={styles.etiqueta}>CATEGORÍA N.º {categoria.id} · {categoria.codigo}</Text>
      <Text style={styles.titulo}>{categoria.nombre}</Text>
      <Text style={styles.dato}>Descripción: {categoria.descripcion ?? 'Sin descripción'}</Text>
      <Text style={styles.dato}>
        Estado: {categoria.activo ? 'ACTIVA' : 'INACTIVA'}
      </Text>
      <Link href={{ pathname: '/categorias/editar/[id]', params: { id: String(categoria.id) } }} asChild>
        <Pressable style={styles.boton} accessibilityRole="button">
          <Text style={styles.botonTexto}>Editar categoría</Text>
        </Pressable>
      </Link>
      <Pressable style={styles.peligro} accessibilityRole="button" onPress={confirmarEliminar}>
        <Text style={styles.botonTexto}>Eliminar categoría</Text>
      </Pressable>
      <Text style={styles.subtitulo}>Productos asociados ({productos.length})</Text>
      {productos.length === 0 ? (
        <EmptyState mensaje="Esta categoría aún no tiene productos." />
      ) : (
        productos.map((p) => (
          <ProductoNavegable
            key={p.id}
            producto={p}
            nombreCategoria={categoria.nombre}
          />
        ))
      )}
      <Text style={styles.pie}>Una categoría puede tener cero, uno o varios productos.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 40 },
  etiqueta: { color: PALETTE.acento, fontWeight: '800', marginTop: 6 },
  titulo: { marginTop: 6, fontSize: 25, color: PALETTE.principal, fontWeight: '800' },
  dato: { marginTop: 9, color: PALETTE.secundario, lineHeight: 22 },
  subtitulo: { fontSize: 18, fontWeight: '800', marginTop: 25, marginBottom: 14, color: PALETTE.principal },
  pie: { color: PALETTE.secundario, textAlign: 'center', marginTop: 13 },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 14, marginTop: 20 },
  peligro: { backgroundColor: '#B42318', borderRadius: 12, padding: 14, marginTop: 10 },
  botonTexto: { color: PALETTE.superficie, textAlign: 'center', fontWeight: '800' },
  accion: { marginTop: 16, backgroundColor: PALETTE.acentoClaro, padding: 17, borderRadius: 12 },
  accionTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
});
