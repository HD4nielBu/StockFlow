import { Link } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ProductoNavegable } from '../../components/ProductoNavegable';
import { useInventario } from '../../state/InventarioContext';
import { PALETTE } from '../../theme/palette';

/** Ruta /productos : CRUD local de productos. */
export default function ProductosScreen() {
  const { categorias, productos } = useInventario();
  return (
    <FlatList
      data={productos}
      keyExtractor={(producto) => String(producto.id)}
      contentContainerStyle={styles.contenido}
      ListHeaderComponent={
        <View style={styles.encabezado}>
          <Text style={styles.titulo}>Productos LOCALES</Text>
          <Text style={styles.ayuda}>Crear, editar, eliminar y consultar su categoría.</Text>
          <Link href="/productos/nuevo" asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>+ Crear producto</Text>
            </Pressable>
          </Link>
        </View>
      }
      renderItem={({ item }) => {
        const categoria = categorias.find((c) => c.id === item.categoriaId);
        return (
          <ProductoNavegable
            producto={item}
            nombreCategoria={categoria?.nombre ?? 'Categoría no encontrada'}
          />
        );
      }}
      ListEmptyComponent={<EmptyState mensaje="No hay productos. Crea el primero." />}
      ListFooterComponent={
        <Text style={styles.pie}>Estado en memoria: todavía no se guarda en PostgreSQL.</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 35 },
  encabezado: { marginBottom: 14 },
  titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  ayuda: { marginTop: 10, color: PALETTE.secundario, lineHeight: 21 },
  boton: { marginTop: 13, padding: 14, backgroundColor: PALETTE.acento, borderRadius: 12 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  pie: { color: PALETTE.acento, textAlign: 'center', marginTop: 10 },
});
