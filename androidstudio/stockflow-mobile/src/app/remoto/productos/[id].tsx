import { useCallback, useEffect, useState } from 'react';
import type { File } from 'expo-file-system';
import { Link, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ReturnButton } from '../../../components/ReturnButton';
import { categoriasApi } from '../../../infra/http/categoriasApi';
import { fotosApi } from '../../../infra/http/fotosApi';
import { productosApi, type ProductoDto } from '../../../infra/http/productosApi';
import { PALETTE } from '../../../theme/palette';
import { volver } from '../../../utils/navegacion';
import { leerIdPositivo } from '../../../utils/routeParams';

/** Ruta /remoto/productos/[id] : GET /api/productos/{id}, su categoría y DELETE. */
export default function DetalleProductoRemotoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const idNumerico = leerIdPositivo(id);
  const [producto, setProducto] = useState<ProductoDto | null>(null);
  const [nombreCategoria, setNombreCategoria] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  const [estadoFoto, setEstadoFoto] = useState('Descargando foto…');

  useFocusEffect(useCallback(() => {
    if (!idNumerico) { setError('El ID de la ruta no es válido.'); setCargando(false); return; }
    let activo = true;
    setError('');
    fotosApi.descargar(idNumerico)
      .then((f) => { if (activo) { setFoto(f); setEstadoFoto(f ? '' : 'Sin foto. Súbela desde «Cámara y fotos».'); } })
      .catch((e) => { if (activo) setEstadoFoto(e instanceof Error ? e.message : String(e)); });
    productosApi.obtener(idNumerico)
      .then(async (p) => {
        const categoria = await categoriasApi.obtener(p.categoriaId);
        if (activo) { setProducto(p); setNombreCategoria(categoria.nombre); }
      })
      .catch((e) => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [idNumerico]));

  // La copia descargada es temporal: se borra al cambiar de foto o salir de la ficha
  useEffect(() => () => { if (foto?.exists) foto.delete(); }, [foto]);

  function eliminar() {
    if (!producto || eliminando) return;
    Alert.alert('Eliminar de PostgreSQL', `¿Eliminar el producto ${producto.codigo}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setEliminando(true);
          productosApi.eliminar(producto.id)
            .then(() => volver(router, '/remoto/productos'))
            .catch((e) => Alert.alert('No fue posible eliminar', e instanceof Error ? e.message : 'Error inesperado'))
            .finally(() => setEliminando(false));
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/remoto/productos" />
      {cargando && <ActivityIndicator size="large" />}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {producto && (
        <>
          <Text style={styles.etiqueta}>PRODUCTO REMOTO N.º {producto.id} · {producto.codigo}</Text>
          <Text style={styles.titulo}>{producto.nombre}</Text>
          <Text style={styles.dato}>Categoría: {nombreCategoria} (id {producto.categoriaId})</Text>
          <Text style={styles.dato}>Unidad: {producto.unidadMedida} · Stock mínimo: {producto.stockMinimoDefault}</Text>
          <Text style={styles.dato}>
            Precio referencial: {producto.precioReferencial === null ? 'sin precio' : `Bs ${producto.precioReferencial.toFixed(2)}`}
          </Text>
          <Text style={styles.dato}>Estado: {producto.activo ? 'ACTIVO' : 'INACTIVO'}</Text>
          <Text style={styles.subtitulo}>Foto en el servidor</Text>
          {foto ? (
            <Image source={{ uri: foto.uri }} style={styles.foto} resizeMode="contain"
              accessibilityLabel={`Foto de ${producto.nombre} guardada en el servidor`} />
          ) : (
            <Text style={styles.dato}>{estadoFoto}</Text>
          )}
          <Link href={{ pathname: '/remoto/productos/editar/[id]', params: { id: String(producto.id) } }} asChild>
            <Pressable style={styles.boton} accessibilityRole="button">
              <Text style={styles.botonTexto}>Editar producto REMOTO</Text>
            </Pressable>
          </Link>
          <Pressable style={styles.peligro} onPress={eliminar} disabled={eliminando} accessibilityRole="button">
            <Text style={styles.botonTexto}>{eliminando ? 'Eliminando…' : 'Eliminar producto en PostgreSQL'}</Text>
          </Pressable>
          <Text style={styles.nota}>Con stock o movimientos, el backend rechaza la eliminación con 409 (RN-01).</Text>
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
  subtitulo: { marginTop: 18, fontWeight: '800', color: PALETTE.principal },
  foto: { width: '100%', height: 200, marginTop: 10, backgroundColor: PALETTE.superficie, borderRadius: 10 },
  nota: { color: PALETTE.secundario, marginTop: 14, fontSize: 13 },
  error: { color: '#B42318', marginTop: 12, lineHeight: 21 },
  boton: { backgroundColor: PALETTE.acento, padding: 16, borderRadius: 12, marginTop: 22 },
  peligro: { backgroundColor: '#B42318', padding: 16, borderRadius: 12, marginTop: 12 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
});
