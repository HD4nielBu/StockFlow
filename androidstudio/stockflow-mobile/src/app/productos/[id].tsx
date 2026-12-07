import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ReturnButton } from '../../components/ReturnButton';
import { useInventario } from '../../state/InventarioContext';
import { PALETTE } from '../../theme/palette';
import { volver } from '../../utils/navegacion';
import { leerIdPositivo } from '../../utils/routeParams';

/** Ruta /productos/1, /productos/2, etc. */
export default function DetalleProductoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { categorias, productos, dispatch } = useInventario();
  const productoId = leerIdPositivo(id);
  const producto = productos.find((p) => p.id === productoId);

  if (!producto) {
    return (
      <View style={styles.contenido}>
        <EmptyState mensaje="No se encontró el producto solicitado o su ID no es válido." />
        <Link href="/productos" asChild>
          <Pressable style={styles.accion} accessibilityRole="link">
            <Text style={styles.accionTexto}>Ir a la lista de productos</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const categoria = categorias.find((c) => c.id === producto.categoriaId);
  const actual = producto; // TypeScript no conserva el narrowing dentro de los callbacks

  function confirmarEliminar() {
    Alert.alert('Eliminar producto', `¿Eliminar ${actual.codigo} · ${actual.nombre}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'PRODUCTO_ELIMINAR', id: actual.id });
          volver(router, '/productos');
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/productos" />
      <Text style={styles.etiqueta}>PRODUCTO N.º {producto.id}</Text>
      <Text style={styles.titulo}>{producto.codigo}</Text>
      <Text style={styles.dato}>Nombre: {producto.nombre}</Text>
      <Text style={styles.dato}>Unidad de medida: {producto.unidadMedida}</Text>
      <Text style={styles.dato}>Stock mínimo por defecto: {producto.stockMinimoDefault}</Text>
      <Text style={styles.dato}>
        Precio referencial: {producto.precioReferencial === null ? 'sin precio' : producto.precioReferencial.toFixed(2)}
      </Text>
      <Link href={{ pathname: '/productos/editar/[id]', params: { id: String(producto.id) } }} asChild>
        <Pressable style={styles.boton} accessibilityRole="button">
          <Text style={styles.botonTexto}>Editar producto</Text>
        </Pressable>
      </Link>
      <Pressable style={styles.peligro} accessibilityRole="button" onPress={confirmarEliminar}>
        <Text style={styles.botonTexto}>Eliminar producto</Text>
      </Pressable>
      <Text style={styles.subtitulo}>Categoría</Text>
      <Text style={styles.dato}>{categoria?.nombre ?? 'Categoría no encontrada'}</Text>
      {categoria ? (
        <Link
          href={{ pathname: '/categorias/[id]', params: { id: String(categoria.id) } }}
          asChild
        >
          <Pressable style={styles.accion} accessibilityRole="link">
            <Text style={styles.accionTexto}>Ver ficha de la categoría →</Text>
          </Pressable>
        </Link>
      ) : (
        <EmptyState mensaje="Este producto no tiene una categoría válida en los datos locales." />
      )}
      <Text style={styles.pie}>Se navega con identificadores, no copiando objetos completos.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 40 },
  etiqueta: { color: PALETTE.acento, fontWeight: '800', marginTop: 6 },
  titulo: { marginTop: 8, fontSize: 28, color: PALETTE.principal, fontWeight: '800' },
  subtitulo: { fontSize: 18, fontWeight: '800', marginTop: 24, color: PALETTE.principal },
  dato: { marginTop: 10, color: PALETTE.secundario, lineHeight: 23 },
  accion: { marginTop: 17, backgroundColor: PALETTE.acentoClaro, padding: 17, borderRadius: 13 },
  accionTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 14, marginTop: 20 },
  peligro: { backgroundColor: '#B42318', borderRadius: 12, padding: 14, marginTop: 10 },
  botonTexto: { color: PALETTE.superficie, textAlign: 'center', fontWeight: '800' },
  pie: { marginTop: 22, textAlign: 'center', lineHeight: 20, color: PALETTE.secundario },
});
