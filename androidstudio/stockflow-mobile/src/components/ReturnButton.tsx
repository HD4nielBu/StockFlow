import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { PALETTE } from '../theme/palette';
import { volver } from '../utils/navegacion';

type Destino = '/' | '/categorias' | '/productos' | '/remoto' | '/remoto/categorias' | '/remoto/productos';
type Props = { destinoSiNoHayHistorial: Destino };

export function ReturnButton({ destinoSiNoHayHistorial }: Props) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => volver(router, destinoSiNoHayHistorial)}
      style={styles.boton}
      accessibilityRole="button"
      accessibilityLabel="Regresar a la pantalla anterior"
    >
      <Text style={styles.texto}>← Volver</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: { alignSelf: 'flex-start', paddingVertical: 12, paddingRight: 14 },
  texto: { color: PALETTE.acento, fontSize: 15, fontWeight: '700' },
});
