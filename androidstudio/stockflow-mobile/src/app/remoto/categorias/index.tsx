import { useCallback, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { categoriasApi, type CategoriaDto } from '../../../infra/http/categoriasApi';
import { PALETTE } from '../../../theme/palette';

/** Ruta /remoto/categorias : GET /api/categorias cada vez que la pantalla recibe el foco. */
export default function CategoriasRemotasScreen() {
  const router = useRouter();
  const [lista, setLista] = useState<CategoriaDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setLista(await categoriasApi.listar());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  }, []);

  // Al volver de crear, editar o eliminar, la lista se pide otra vez al servidor
  useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

  return (
    <FlatList
      contentContainerStyle={styles.contenido}
      data={lista}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <Text style={styles.titulo}>Categorías en PostgreSQL</Text>
          <Link href="/remoto/categorias/nuevo" asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>+ Nueva categoría REMOTA</Text>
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
          accessibilityLabel={`Ver categoría remota ${item.nombre}`}
          onPress={() => router.push({ pathname: '/remoto/categorias/[id]', params: { id: String(item.id) } })}
        >
          <Text style={styles.nombre}>{item.nombre}</Text>
          <Text style={styles.dato}>{item.codigo} · {item.activo ? 'ACTIVA' : 'INACTIVA'} · id {item.id}</Text>
        </Pressable>
      )}
      ListEmptyComponent={!cargando && !error ? <Text style={styles.dato}>No hay categorías en la base.</Text> : undefined}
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
