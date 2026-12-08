import { Link } from 'expo-router';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { MetricCard } from '../components/MetricCard';
import { useInventarioStats } from '../hooks/useInventarioStats';
import { PALETTE } from '../theme/palette';

/** Ruta / : menú de la aplicación. */
export default function InicioScreen() {
  const resumen = useInventarioStats();
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={styles.etiqueta}>PROGRAMACIÓN APLICADA · INVENTARIO DE ALMACÉN</Text>
      <Text style={styles.titulo}>StockFlow Mobile</Text>
      <Text style={styles.descripcion}>
        Navegación entre pantallas con Expo Router, React Native y TypeScript.
      </Text>
      <View style={styles.metricas}>
        <MetricCard etiqueta="Categorías" valor={resumen.categorias} />
        <MetricCard etiqueta="Productos" valor={resumen.productos} />
      </View>
      <View style={styles.metricas}>
        <MetricCard etiqueta="Categorías sin productos" valor={resumen.categoriasSinProductos} />
      </View>
      <Text style={styles.subtitulo}>¿Dónde quieres entrar?</Text>
      <Link href="/categorias" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTitulo}>Explorar categorías →</Text>
          <Text style={styles.botonSub}>Ver categorías y sus productos asociados</Text>
        </Pressable>
      </Link>
      <Link href="/productos" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTitulo}>Explorar productos →</Text>
          <Text style={styles.botonSub}>Consultar todos los productos de ejemplo</Text>
        </Pressable>
      </Link>
      <Link href="/remoto" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTitulo}>Datos REST persistidos →</Text>
          <Text style={styles.botonSub}>Categorías y productos guardados en PostgreSQL a través de Spring Boot</Text>
        </Pressable>
      </Link>
      <Link href="/diagnostico" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTitulo}>Diagnóstico API →</Text>
          <Text style={styles.botonSub}>Probar la conexión real con el backend (GET /api/health)</Text>
        </Pressable>
      </Link>
      <Link href="/ayuda" asChild>
        <Pressable style={styles.botonSuave} accessibilityRole="link">
          <Text style={styles.botonTitulo}>Acerca de esta guía</Text>
        </Pressable>
      </Link>
      <Text style={styles.aviso}>
        Explorar categorías y productos usa datos locales en memoria; «Datos REST persistidos» usa la API.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { paddingHorizontal: 18, paddingTop: 24, paddingBottom: 42 },
  etiqueta: { fontSize: 12, fontWeight: '800', color: PALETTE.acento },
  titulo: { marginTop: 8, fontSize: 28, fontWeight: '800', color: PALETTE.principal },
  descripcion: { marginTop: 10, lineHeight: 23, color: PALETTE.secundario },
  metricas: { flexDirection: 'row', gap: 10, marginTop: 20 },
  subtitulo: { marginTop: 25, marginBottom: 12, color: PALETTE.principal, fontSize: 18, fontWeight: '800' },
  boton: { backgroundColor: PALETTE.superficie, borderRadius: 14, padding: 17,
    borderWidth: 1, borderColor: PALETTE.borde, marginBottom: 11 },
  botonTitulo: { color: PALETTE.principal, fontSize: 16, fontWeight: '800' },
  botonSub: { color: PALETTE.secundario, marginTop: 6, lineHeight: 20 },
  botonSuave: { backgroundColor: PALETTE.acentoClaro, borderRadius: 14, padding: 17 },
  aviso: { marginTop: 23, lineHeight: 21, color: PALETTE.acento, fontSize: 13 },
});
