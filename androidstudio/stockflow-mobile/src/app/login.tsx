import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { ReturnButton } from '../components/ReturnButton';
import { useAuth } from '../state/AuthContext';
import { PALETTE } from '../theme/palette';

/** Ruta /login: el ÚNICO lugar donde se escribe la contraseña. Se envía a POST /api/auth/login y se olvida. */
export default function LoginScreen() {
  const { login, aviso } = useAuth();
  const router = useRouter();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    if (!usuario.trim() || !contrasena) {
      setError('Escribe el usuario y la contraseña.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await login(usuario, contrasena);
      setContrasena('');
      router.replace('/remoto');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <ReturnButton destinoSiNoHayHistorial="/" />
      <Text style={styles.titulo}>Iniciar sesión</Text>
      <Text style={styles.ayuda}>Los datos persistidos (API) exigen un token. Usa tu usuario de StockFlow.</Text>
      {aviso ? <Text style={styles.aviso}>{aviso}</Text> : null}
      <Text style={styles.etiqueta}>Usuario</Text>
      <TextInput
        style={styles.campo}
        value={usuario}
        onChangeText={setUsuario}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="admin"
        accessibilityLabel="Usuario"
      />
      <Text style={styles.etiqueta}>Contraseña</Text>
      <TextInput
        style={styles.campo}
        value={contrasena}
        onChangeText={setContrasena}
        secureTextEntry
        autoCapitalize="none"
        onSubmitEditing={entrar}
        accessibilityLabel="Contraseña"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        style={[styles.boton, enviando && styles.botonOcupado]}
        onPress={entrar}
        disabled={enviando}
        accessibilityRole="button"
      >
        <Text style={styles.botonTexto}>{enviando ? 'Verificando…' : 'Entrar'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, paddingBottom: 40 },
  titulo: { marginTop: 8, fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  ayuda: { color: PALETTE.secundario, lineHeight: 23, marginTop: 10, marginBottom: 6 },
  aviso: { color: PALETTE.principal, backgroundColor: PALETTE.superficie, padding: 12, borderRadius: 10, marginTop: 8 },
  etiqueta: { fontWeight: '700', color: PALETTE.principal, marginTop: 14, marginBottom: 6 },
  campo: { backgroundColor: PALETTE.superficie, borderRadius: 10, padding: 12, fontSize: 16 },
  error: { color: '#B42318', marginTop: 12, lineHeight: 21 },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 16, marginTop: 20 },
  botonOcupado: { opacity: 0.6 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
});
