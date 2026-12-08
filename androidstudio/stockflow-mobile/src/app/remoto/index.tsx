import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { contarPendientes } from '../../offline/cache';
import { useAuth } from '../../state/AuthContext';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ReturnButton } from '../../components/ReturnButton';
import { apiUrl } from '../../infra/http/apiClient';
import { PALETTE } from '../../theme/palette';

/** Ruta /remoto : área de datos persistidos, separada del laboratorio local. */
export default function AreaRemotaScreen() {
  const { sesion, logout } = useAuth();
  const [pendientes, setPendientes] = useState(0);
  useFocusEffect(useCallback(() => { contarPendientes().then(setPendientes).catch(() => setPendientes(0)); }, []));
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/" />
      <Text style={styles.titulo}>Datos PERSISTIDOS (API)</Text>
      <Text style={styles.sesion}>
        Sesión: {sesion?.usuario ?? '—'} ({sesion?.roles.join(', ') || 'sin rol'})
      </Text>
      {sesion && !sesion.roles.includes('ADMINISTRADOR') && (
        <Text style={styles.aviso}>
          Tu rol solo permite CONSULTAR. Crear, editar o borrar lo rechaza el servidor (HTTP 403).
        </Text>
      )}
      <Text style={styles.ayuda}>
        Estas pantallas consultan Spring Boot y PostgreSQL en {apiUrl()}. Son distintas de las pantallas
        locales: lo que hagas aquí sobrevive al cerrar la app.
      </Text>
      <Link href="/remoto/categorias" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTexto}>CRUD REST de categorías →</Text>
        </Pressable>
      </Link>
      <Link href="/remoto/productos" asChild>
        <Pressable style={styles.botonSeparado} accessibilityRole="link">
          <Text style={styles.botonTexto}>CRUD REST de productos →</Text>
        </Pressable>
      </Link>
      <Text style={styles.ayuda}>
        Cada producto guarda su categoria_id en PostgreSQL: la ficha de una categoría remota lista sus productos.
      </Text>
      <Link href="/remoto/fotos" asChild>
        <Pressable style={styles.botonSeparadoAbajo} accessibilityRole="link">
          <Text style={styles.botonTexto}>Cámara y fotos de productos →</Text>
        </Pressable>
      </Link>
      <Link href="/remoto/offline" asChild>
        <Pressable style={styles.boton} accessibilityRole="link">
          <Text style={styles.botonTexto}>SQLite y sincronización offline →</Text>
        </Pressable>
      </Link>
      {pendientes > 0 && (
        <Text style={styles.ayuda}>
          Tienes {pendientes} cambio(s) sin sincronizar. Se conservan en el teléfono aunque cierres sesión.
        </Text>
      )}
      <Pressable style={styles.botonSalir} onPress={logout} accessibilityRole="button">
        <Text style={styles.botonSalirTexto}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  aviso: { color: PALETTE.inactivo, fontWeight: '600', marginBottom: 8 },
  contenido: { padding: 20, paddingBottom: 40 },
  titulo: { marginTop: 8, fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  ayuda: { color: PALETTE.secundario, lineHeight: 23, marginTop: 14, marginBottom: 15 },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 16 },
  botonSeparado: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 16, marginTop: 12 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  botonSeparadoAbajo: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 16, marginBottom: 12 },
  sesion: { marginTop: 6, color: PALETTE.principal, fontWeight: '700' },
  botonSalir: { marginTop: 14, borderWidth: 2, borderColor: PALETTE.principal, borderRadius: 12, padding: 14 },
  botonSalirTexto: { color: PALETTE.principal, fontWeight: '800', textAlign: 'center' },
});
