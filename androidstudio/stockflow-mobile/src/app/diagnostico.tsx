import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { ReturnButton } from '../components/ReturnButton';
import { API_URL_POR_DEFECTO, apiRequest, apiUrl, cargarApiUrl, guardarApiUrl } from '../infra/http/apiClient';
import { PALETTE } from '../theme/palette';

/** Respuesta de HealthController (GET /api/health). */
type Salud = { status: string; application: string; stage: string };

/** Ruta /diagnostico : prueba de conectividad real Android → Spring Boot, sin CRUD. */
export default function DiagnosticoScreen() {
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState('Todavía no se hizo la prueba.');
  const [url, setUrl] = useState(apiUrl());
  const [vigente, setVigente] = useState(apiUrl());
  useEffect(() => {
    let activo = true;
    cargarApiUrl().then(() => { if (activo) { setUrl(apiUrl()); setVigente(apiUrl()); } });
    return () => { activo = false; };
  }, []);

  async function guardar(texto: string) {
    try {
      const nueva = await guardarApiUrl(texto);
      setVigente(nueva);
      setUrl(nueva);
      setResultado('URL guardada. Pulsa «Probar GET /health» para comprobarla.');
    } catch (error) {
      setResultado(error instanceof Error ? error.message : 'No se pudo guardar la URL');
    }
  }

  async function probar() {
    setCargando(true);
    setResultado('Consultando...');
    try {
      const salud = await apiRequest<Salud>('/health');
      // Otro servidor puede responder 200 con un JSON ajeno: verificar la forma antes de mostrarla
      if (typeof salud?.status !== 'string' || typeof salud.application !== 'string') {
        throw new Error('Respondió un servidor que no es la API de StockFlow: revisa la URL del servidor.');
      }
      setResultado(`HTTP 200 - ${salud.status} - ${salud.application}\nEtapa: ${salud.stage}`);
    } catch (error) {
      setResultado(error instanceof Error ? error.message : 'Error no identificado');
    } finally {
      setCargando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ReturnButton destinoSiNoHayHistorial="/" />
      <Text style={styles.titulo}>Diagnóstico REST</Text>
      <Text style={styles.label}>URL efectiva: {vigente}</Text>
      <Text style={styles.label}>
        En el emulador Android, 10.0.2.2 apunta a la PC anfitriona. En un celular o iPhone real escribe la IP de
        la PC en la misma red Wi-Fi (ipconfig → IPv4), por ejemplo http://192.168.1.50:8080.
      </Text>
      <TextInput
        style={styles.campo}
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel="URL del servidor"
        placeholder={API_URL_POR_DEFECTO}
      />
      <Pressable accessibilityRole="button" onPress={() => guardar(url)} style={styles.botonSecundario}>
        <Text style={styles.botonTexto}>Guardar URL del servidor</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => guardar('')} style={styles.enlace}>
        <Text style={styles.enlaceTexto}>Restablecer a la de fábrica ({API_URL_POR_DEFECTO})</Text>
      </Pressable>
      <Text style={styles.label}>Swagger en el navegador NO confirma la conexión desde Android.</Text>
      <Pressable accessibilityRole="button" onPress={probar} disabled={cargando} style={styles.boton}>
        <Text style={styles.botonTexto}>Probar GET /health</Text>
      </Pressable>
      {cargando && <ActivityIndicator size="large" style={styles.espacio} />}
      <Text selectable style={styles.resultado}>{resultado}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, paddingBottom: 40 },
  titulo: { marginTop: 8, fontSize: 24, fontWeight: '800', color: PALETTE.principal },
  label: { color: PALETTE.secundario, marginTop: 14, lineHeight: 22 },
  boton: { backgroundColor: PALETTE.acento, padding: 17, borderRadius: 12, marginTop: 25 },
  botonTexto: { color: PALETTE.superficie, textAlign: 'center', fontWeight: '800' },
  espacio: { marginTop: 16 },
  campo: { marginTop: 14, borderWidth: 1, borderColor: PALETTE.borde, borderRadius: 10, padding: 12,
    backgroundColor: PALETTE.superficie, color: PALETTE.principal },
  botonSecundario: { backgroundColor: PALETTE.principal, padding: 15, borderRadius: 12, marginTop: 12 },
  enlace: { paddingVertical: 12 },
  enlaceTexto: { color: PALETTE.acento, textAlign: 'center', fontWeight: '600' },
  resultado: { marginTop: 22, padding: 14, borderRadius: 12, backgroundColor: PALETTE.acentoClaro,
    color: PALETTE.principal, lineHeight: 23 },
});
