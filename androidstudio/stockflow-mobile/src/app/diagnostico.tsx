import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ReturnButton } from '../components/ReturnButton';
import { API_URL, apiRequest } from '../infra/http/apiClient';
import { PALETTE } from '../theme/palette';

/** Respuesta de HealthController (GET /api/health). */
type Salud = { status: string; application: string; stage: string };

/** Ruta /diagnostico : prueba de conectividad real Android → Spring Boot, sin CRUD. */
export default function DiagnosticoScreen() {
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState('Todavía no se hizo la prueba.');

  async function probar() {
    setCargando(true);
    setResultado('Consultando...');
    try {
      const salud = await apiRequest<Salud>('/health');
      // Otro servidor puede responder 200 con un JSON ajeno: verificar la forma antes de mostrarla
      if (typeof salud?.status !== 'string' || typeof salud.application !== 'string') {
        throw new Error('Respondió un servidor que no es la API de StockFlow: revisa la URL en .env.');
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
      <Text style={styles.label}>URL efectiva: {API_URL}</Text>
      <Text style={styles.label}>En el emulador Android, 10.0.2.2 apunta a la PC anfitriona.</Text>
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
  resultado: { marginTop: 22, padding: 14, borderRadius: 12, backgroundColor: PALETTE.acentoClaro,
    color: PALETTE.principal, lineHeight: 23 },
});
