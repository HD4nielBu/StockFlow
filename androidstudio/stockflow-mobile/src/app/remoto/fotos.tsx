import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Link } from 'expo-router';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { fotosApi } from '../../infra/http/fotosApi';
import { productosApi, type ProductoDto } from '../../infra/http/productosApi';
import { PALETTE } from '../../theme/palette';

/** Ruta /remoto/fotos : elegir producto → galería o cámara → vista previa LOCAL → subir al backend. */
export default function FotosProductosScreen() {
  const [productos, setProductos] = useState<ProductoDto[]>([]);
  const [id, setId] = useState<number | null>(null);
  const [imagen, setImagen] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [estado, setEstado] = useState('Selecciona un producto y una imagen.');
  const [subida, setSubida] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let activo = true;
    productosApi.listar()
      .then((lista) => { if (activo) setProductos(lista); })
      .catch((e) => { if (activo) setEstado(e instanceof Error ? e.message : String(e)); });
    return () => { activo = false; };
  }, []);

  async function elegir(origen: 'camara' | 'galeria') {
    if (!id) { Alert.alert('Primero', 'Selecciona un producto.'); return; }
    try {
      if (origen === 'camara') {
        // El permiso se pide AHORA, al usar la cámara; la galería usa el selector del sistema y no lo necesita
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setEstado(permiso.canAskAgain
            ? 'Permiso de cámara denegado. Puedes usar la galería o volver a intentarlo.'
            : 'Permiso de cámara denegado de forma permanente: actívalo en Ajustes > Apps > Expo Go > Permisos.');
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const resultado = origen === 'camara'
        ? await ImagePicker.launchCameraAsync(opciones)
        : await ImagePicker.launchImageLibraryAsync(opciones);
      if (!resultado.canceled && resultado.assets.length > 0) {
        setImagen(resultado.assets[0]);
        setSubida(null);
        setEstado('Vista previa LOCAL: todavía no se envió al servidor.');
      }
    } catch (e) {
      // p. ej. un emulador sin cámara configurada
      setEstado(`No se pudo abrir ${origen === 'camara' ? 'la cámara' : 'la galería'}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  async function subir() {
    if (!id || !imagen || ocupado) return;
    setOcupado(true);
    try {
      const r = await fotosApi.subir(id, imagen.uri);
      setEstado(`Servidor guardó ${r.filename} (${r.size} bytes) para el producto ${r.productoId}.`);
      setSubida(r.productoId);
    } catch (e) {
      setEstado(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={styles.titulo}>Foto de un producto remoto</Text>
      <Text style={styles.ayuda}>JPEG o PNG de hasta 4 MB. Una foto por producto: subir otra la reemplaza.</Text>
      {productos.map((p) => (
        <Pressable key={p.id} onPress={() => { setId(p.id); setImagen(null); setSubida(null); }}
          style={[styles.opcion, id === p.id && styles.elegido]} accessibilityRole="radio"
          accessibilityState={{ selected: id === p.id }}>
          <Text>{id === p.id ? '◉ ' : '○ '}{p.codigo} · {p.nombre}</Text>
        </Pressable>
      ))}
      <Pressable style={styles.boton} onPress={() => void elegir('galeria')} accessibilityRole="button">
        <Text style={styles.blanco}>Seleccionar imagen de galería</Text>
      </Pressable>
      <Pressable style={styles.boton} onPress={() => void elegir('camara')} accessibilityRole="button">
        <Text style={styles.blanco}>Tomar fotografía</Text>
      </Pressable>
      {imagen && <Image source={{ uri: imagen.uri }} style={styles.foto} resizeMode="contain" accessibilityLabel="Vista previa local" />}
      <Pressable style={[styles.boton, (!imagen || ocupado) && styles.inactivo]} disabled={!imagen || ocupado}
        onPress={() => void subir()} accessibilityRole="button">
        <Text style={styles.blanco}>{ocupado ? 'Subiendo…' : 'Subir imagen al backend'}</Text>
      </Pressable>
      {ocupado && <ActivityIndicator />}
      <Text accessibilityRole="alert" style={styles.ayuda}>{estado}</Text>
      {subida !== null && (
        <Link href={{ pathname: '/remoto/productos/[id]', params: { id: String(subida) } }} asChild>
          <Pressable style={styles.secundario} accessibilityRole="link">
            <Text style={styles.secundarioTexto}>Ver la foto guardada en el servidor →</Text>
          </Pressable>
        </Link>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 45 },
  titulo: { fontSize: 22, fontWeight: '800', color: PALETTE.principal },
  ayuda: { color: PALETTE.secundario, marginVertical: 12, lineHeight: 23 },
  opcion: { borderColor: PALETTE.borde, backgroundColor: PALETTE.superficie, borderWidth: 1, padding: 12, borderRadius: 9, marginTop: 8 },
  elegido: { borderColor: PALETTE.acento, backgroundColor: PALETTE.acentoClaro },
  boton: { backgroundColor: PALETTE.acento, padding: 14, borderRadius: 12, marginTop: 12 },
  inactivo: { opacity: 0.5 },
  blanco: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  foto: { width: '100%', height: 210, marginTop: 15 },
  secundario: { backgroundColor: PALETTE.acentoClaro, borderRadius: 12, padding: 13 },
  secundarioTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
});
