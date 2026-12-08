import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CategoriaForm } from '../../../components/CategoriaForm';
import type { CategoriaFormValue } from '../../../domain/validaciones';
import type { CategoriaDto } from '../../../infra/http/categoriasApi';
import { descartarPendiente, dejarPendiente, listarCache, listarPendientes, sincronizarPendientes, type Pendiente } from '../../../offline/cache';
import { PALETTE } from '../../../theme/palette';
import { volver } from '../../../utils/navegacion';
import { leerIdPositivo } from '../../../utils/routeParams';

/** Ruta /remoto/offline/[id] : edita la copia de SQLite; el cambio queda EN COLA, PostgreSQL no cambia. */
export default function EditorOfflineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const idNumerico = leerIdPositivo(id);
  const [cache, setCache] = useState<CategoriaDto[] | null>(null);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let activo = true;
    void Promise.all([listarCache(), listarPendientes()]).then(([c, p]) => {
      if (!activo) return;
      setCache(c);
      setPendiente(p.find((x) => x.categoriaId === idNumerico) ?? null);
    });
    return () => { activo = false; };
  }, [idNumerico]);

  const categoria = cache?.find((c) => c.id === idNumerico);
  const salir = () => volver(router, '/remoto/offline');

  async function guardar(valor: CategoriaFormValue) {
    if (!categoria) return;
    try {
      await dejarPendiente(categoria, { ...valor, descripcion: valor.descripcion || null });
      salir();
    } catch (e) {
      Alert.alert('SQLite', e instanceof Error ? e.message : String(e));
    }
  }

  async function resolver(accion: 'descartar' | 'forzar') {
    setOcupado(true);
    try {
      if (accion === 'descartar') {
        await descartarPendiente(idNumerico!);
        salir();
        return;
      }
      const r = await sincronizarPendientes(idNumerico!);
      if (r.enviados === 1) salir();
      else Alert.alert('No se envió', r.fallidos.join('\n') || 'Sigue en la cola.');
    } finally {
      setOcupado(false);
    }
  }

  if (!cache) return <View style={styles.centro}><ActivityIndicator size="large" /></View>;
  if (!categoria) {
    return <View style={styles.centro}><Text style={styles.error}>Esa categoría no está en el caché. Descárgalo con conexión.</Text></View>;
  }
  const inicial = pendiente?.valor ?? categoria;
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      {pendiente?.estado === 'CONFLICTO' && (
        <View style={styles.conflicto}>
          <Text style={styles.conflictoTitulo}>⚠ Conflicto</Text>
          <Text style={styles.conflictoTexto}>
            {pendiente.detalle}{'\n'}Tu cambio: «{pendiente.valor.nombre}» ({pendiente.valor.codigo}). Si lo envías,
            reemplaza lo que guardó la otra sesión.
          </Text>
          <Pressable style={styles.botonSecundario} disabled={ocupado}
            onPress={() => void resolver('descartar')} accessibilityRole="button">
            <Text style={styles.botonSecundarioTexto}>Descartar mi cambio</Text>
          </Pressable>
          <Pressable style={styles.botonPeligro} disabled={ocupado}
            onPress={() => void resolver('forzar')} accessibilityRole="button">
            <Text style={styles.botonPeligroTexto}>Enviar de todos modos</Text>
          </Pressable>
        </View>
      )}
      {pendiente?.estado === 'PENDIENTE' && (
        <Pressable style={styles.descartar} disabled={ocupado}
          onPress={() => void resolver('descartar')} accessibilityRole="button">
          <Text style={styles.botonSecundarioTexto}>Descartar el cambio pendiente</Text>
        </Pressable>
      )}
      <CategoriaForm
        otras={cache.filter((c) => c.id !== categoria.id)}
        valorInicial={{ codigo: inicial.codigo, nombre: inicial.nombre,
          descripcion: inicial.descripcion ?? '', activo: inicial.activo }}
        textoBoton="Guardar cambio PENDIENTE"
        alGuardar={(v) => void guardar(v)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, padding: 20, justifyContent: 'center' },
  error: { color: '#B42318', textAlign: 'center', lineHeight: 22 },
  conflicto: { margin: 18, marginBottom: 0, padding: 14, borderRadius: 12, borderWidth: 2, borderColor: '#B42318',
    backgroundColor: PALETTE.superficie },
  conflictoTitulo: { color: '#B42318', fontWeight: '800', fontSize: 17 },
  conflictoTexto: { color: PALETTE.principal, marginTop: 6, lineHeight: 21 },
  botonSecundario: { backgroundColor: PALETTE.acentoClaro, borderRadius: 12, padding: 13, marginTop: 12 },
  botonSecundarioTexto: { color: PALETTE.principal, fontWeight: '700', textAlign: 'center' },
  botonPeligro: { backgroundColor: '#B42318', borderRadius: 12, padding: 13, marginTop: 10 },
  botonPeligroTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  descartar: { backgroundColor: PALETTE.acentoClaro, borderRadius: 12, padding: 13, margin: 18, marginBottom: 0 },
});
