import { Link, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoriaCard } from '../../components/CategoriaCard';
import { EmptyState } from '../../components/EmptyState';
import { productosDe } from '../../domain/inventarioRules';
import { useInventario } from '../../state/InventarioContext';
import { PALETTE } from '../../theme/palette';

/** Ruta /categorias : lista leída del proveedor de estado. */
export default function CategoriasScreen() {
  const router = useRouter();
  const { categorias, productos } = useInventario();
  return (
    <FlatList
      data={categorias}
      keyExtractor={(categoria) => String(categoria.id)}
      contentContainerStyle={styles.contenido}
      ListHeaderComponent={
        <View style={styles.encabezado}>
          <Text style={styles.titulo}>Categorías LOCALES</Text>
          <Text style={styles.ayuda}>
            Se conservan hasta que cierres o recargues la aplicación.
          </Text>
          <Link href="/categorias/nuevo" asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>+ Crear categoría</Text>
            </Pressable>
          </Link>
        </View>
      }
      renderItem={({ item }) => (
        <CategoriaCard
          categoria={item}
          cantidadProductos={productosDe(item.id, productos).length}
          seleccionada={false}
          alSeleccionar={() => router.push({
            pathname: '/categorias/[id]',
            params: { id: String(item.id) },
          })}
        />
      )}
      ListEmptyComponent={<EmptyState mensaje="No hay categorías. Crea la primera." />}
      ListFooterComponent={
        <Text style={styles.pie}>Estado en memoria: todavía no se guarda en PostgreSQL.</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 35 },
  encabezado: { marginBottom: 12 },
  titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  ayuda: { marginTop: 10, color: PALETTE.secundario, lineHeight: 22 },
  boton: { marginTop: 13, padding: 14, backgroundColor: PALETTE.acento, borderRadius: 12 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  pie: { textAlign: 'center', color: PALETTE.acento, marginTop: 14, fontSize: 13 },
});
