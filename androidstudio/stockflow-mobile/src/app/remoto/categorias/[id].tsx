import { useCallback, useState } from 'react';
import { Link, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ReturnButton } from '../../../components/ReturnButton';
import { categoriasApi, type CategoriaDto } from '../../../infra/http/categoriasApi';
import { productosApi, type ProductoDto } from '../../../infra/http/productosApi';
import { PALETTE } from '../../../theme/palette';
import { volver } from '../../../utils/navegacion';
import { leerIdPositivo } from '../../../utils/routeParams';

/** Ruta /remoto/categorias/[id] : GET /api/categorias/{id} y DELETE. */
export default function DetalleCategoriaRemotaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const idNumerico = leerIdPositivo(id);
  const [categoria, setCategoria] = useState<CategoriaDto | null>(null);
  const [productos, setProductos] = useState<ProductoDto[]>([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);

  // Se vuelve a pedir al recibir el foco: al regresar de Editar muestra lo guardado en PostgreSQL
  useFocusEffect(useCallback(() => {
    if (!idNumerico) { setError('El ID de la ruta no es válido.'); setCargando(false); return; }
    let activo = true; // evita actualizar el estado si la pantalla ya perdió el foco
    setError('');
    // Relación 1:N resuelta en PostgreSQL: GET /api/productos/categoria/{id}
    Promise.all([categoriasApi.obtener(idNumerico), productosApi.listarPorCategoria(idNumerico)])
      .then(([c, p]) => { if (activo) { setCategoria(c); setProductos(p); } })
      .catch((e) => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [idNumerico]));

  function eliminar() {
    if (!categoria || eliminando) return;
    Alert.alert('Eliminar de PostgreSQL', `¿Eliminar la categoría ${categoria.nombre}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setEliminando(true);
          categoriasApi.eliminar(categoria.id)
            .then(() => volver(router, '/remoto/categorias'))
            .catch((e) => Alert.alert('No fue posible eliminar', e instanceof Error ? e.message : 'Error inesperado'))
            .finally(() => setEliminando(false));
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/remoto/categorias" />
      {cargando && <ActivityIndicator size="large" />}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {categoria && (
        <>
          <Text style={styles.etiqueta}>CATEGORÍA REMOTA N.º {categoria.id} · {categoria.codigo}</Text>
          <Text style={styles.titulo}>{categoria.nombre}</Text>
          <Text style={styles.dato}>Descripción: {categoria.descripcion ?? 'Sin descripción'}</Text>
          <Text style={styles.dato}>Estado: {categoria.activo ? 'ACTIVA' : 'INACTIVA'}</Text>
          <Link href={{ pathname: '/remoto/categorias/editar/[id]', params: { id: String(categoria.id) } }} asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>Editar registro REMOTO</Text>
            </Pressable>
          </Link>
          <Pressable style={styles.peligro} onPress={eliminar} disabled={eliminando} accessibilityRole="button">
            <Text style={styles.botonTexto}>{eliminando ? 'Eliminando…' : 'Eliminar en PostgreSQL'}</Text>
          </Pressable>
          <Text style={styles.nota}>Si tiene productos, el backend rechaza la eliminación con 409 (ADR-004).</Text>
          <Text style={styles.subtitulo}>Productos de esta categoría ({productos.length})</Text>
          {productos.length === 0 && <Text style={styles.dato}>Esta categoría aún no tiene productos.</Text>}
          {productos.map((p) => (
            <Pressable key={p.id} style={styles.tarjeta} accessibilityRole="button"
              accessibilityLabel={`Ver producto remoto ${p.codigo}`}
              onPress={() => router.push({ pathname: '/remoto/productos/[id]', params: { id: String(p.id) } })}>
              <Text style={styles.tarjetaTitulo}>{p.nombre}</Text>
              <Text style={styles.dato}>{p.codigo} · {p.unidadMedida}</Text>
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, paddingBottom: 45 },
  etiqueta: { color: PALETTE.acento, fontWeight: '800', marginTop: 6 },
  titulo: { marginTop: 6, fontSize: 24, fontWeight: '800', color: PALETTE.principal },
  dato: { color: PALETTE.secundario, marginTop: 10, lineHeight: 22 },
  nota: { color: PALETTE.secundario, marginTop: 14, fontSize: 13 },
  subtitulo: { fontSize: 18, fontWeight: '800', marginTop: 25, marginBottom: 6, color: PALETTE.principal },
  tarjeta: { backgroundColor: PALETTE.superficie, borderWidth: 1, borderColor: PALETTE.borde,
    padding: 14, marginTop: 8, borderRadius: 12 },
  tarjetaTitulo: { fontSize: 16, color: PALETTE.principal, fontWeight: '800' },
  error: { color: '#B42318', marginTop: 12, lineHeight: 21 },
  boton: { backgroundColor: PALETTE.acento, padding: 16, borderRadius: 12, marginTop: 22 },
  peligro: { backgroundColor: '#B42318', padding: 16, borderRadius: 12, marginTop: 12 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
});
