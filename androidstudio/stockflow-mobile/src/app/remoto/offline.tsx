import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CategoriaDto } from '../../infra/http/categoriasApi';
import { descargarCategorias, listarCache, listarPendientes, sincronizarPendientes, type Pendiente } from '../../offline/cache';
import { PALETTE } from '../../theme/palette';

/** Ruta /remoto/offline : copia en SQLite (se lee sin red) y cola de ediciones que se envía A MANO. */
export default function OfflineScreen() {
  const router = useRouter();
  const [lista, setLista] = useState<CategoriaDto[]>([]);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [trabajando, setTrabajando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    try {
      setLista(await listarCache());
      setPendientes(await listarPendientes());
    } catch (e) {
      setMensaje(`SQLite: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);
  useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));

  async function ejecutar(accion: 'descargar' | 'sincronizar') {
    setTrabajando(true);
    setMensaje('');
    try {
      if (accion === 'descargar') {
        setMensaje(`${await descargarCategorias()} categorías descargadas para consultar sin conexión.`);
      } else {
        const r = await sincronizarPendientes();
        setMensaje([
          `${r.enviados} enviados a PostgreSQL.`,
          r.conflictos ? `${r.conflictos} en CONFLICTO: tócalos para decidir.` : '',
          r.fallidos.length ? `Siguen en cola: ${r.fallidos.join('; ')}` : '',
        ].filter(Boolean).join('\n'));
      }
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : String(e));
    } finally {
      await cargar();
      setTrabajando(false);
    }
  }

  const pendienteDe = (id: number) => pendientes.find((p) => p.categoriaId === id);

  return (
    <FlatList
      contentContainerStyle={styles.contenido}
      data={lista}
      keyExtractor={(c) => String(c.id)}
      ListHeaderComponent={
        <View>
          <Text style={styles.titulo}>SQLite: copia local y cola</Text>
          <Text style={styles.ayuda}>
            Pendientes: {pendientes.length}. Nada se envía solo: sincronizas tú, cuando hay conexión.
          </Text>
          <Pressable style={[styles.boton, trabajando && styles.ocupado]} disabled={trabajando}
            onPress={() => void ejecutar('descargar')} accessibilityRole="button">
            <Text style={styles.botonTexto}>Descargar categorías desde REST</Text>
          </Pressable>
          <Pressable style={[styles.boton, trabajando && styles.ocupado]} disabled={trabajando}
            onPress={() => void ejecutar('sincronizar')} accessibilityRole="button">
            <Text style={styles.botonTexto}>Sincronizar cambios pendientes</Text>
          </Pressable>
          {trabajando && <ActivityIndicator size="large" style={{ marginTop: 10 }} />}
          {!!mensaje && <Text accessibilityRole="alert" style={styles.mensaje}>{mensaje}</Text>}
        </View>
      }
      renderItem={({ item }) => {
        const p = pendienteDe(item.id);
        return (
          <Pressable
            style={[styles.tarjeta, p?.estado === 'CONFLICTO' && styles.tarjetaConflicto]}
            accessibilityRole="button"
            accessibilityLabel={`Editar sin red ${item.nombre}`}
            onPress={() => router.push({ pathname: '/remoto/offline/[id]', params: { id: String(item.id) } })}
          >
            <Text style={styles.nombre}>{item.nombre}</Text>
            <Text style={styles.dato}>{item.codigo} · {item.activo ? 'ACTIVA' : 'INACTIVA'} · id {item.id}</Text>
            {p && (
              <Text style={p.estado === 'CONFLICTO' ? styles.conflicto : styles.pendiente}>
                {p.estado === 'CONFLICTO' ? '⚠ CONFLICTO' : '✎ PENDIENTE'}: «{p.valor.nombre}»
                {p.detalle ? `\n${p.detalle}` : ''}
              </Text>
            )}
          </Pressable>
        );
      }}
      ListEmptyComponent={
        <Text style={styles.dato}>El caché está vacío. Con conexión, pulsa «Descargar categorías desde REST».</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 45 },
  titulo: { fontSize: 23, fontWeight: '800', color: PALETTE.principal },
  ayuda: { color: PALETTE.secundario, marginTop: 10, lineHeight: 22 },
  boton: { backgroundColor: PALETTE.acento, borderRadius: 12, padding: 14, marginTop: 10 },
  ocupado: { opacity: 0.6 },
  botonTexto: { color: PALETTE.superficie, fontWeight: '800', textAlign: 'center' },
  mensaje: { color: PALETTE.principal, marginVertical: 12, lineHeight: 21 },
  tarjeta: { backgroundColor: PALETTE.superficie, borderWidth: 1, borderColor: PALETTE.borde,
    padding: 16, marginVertical: 6, borderRadius: 12 },
  tarjetaConflicto: { borderColor: '#B42318', borderWidth: 2 },
  nombre: { fontSize: 17, color: PALETTE.principal, fontWeight: '800', marginBottom: 6 },
  dato: { color: PALETTE.secundario },
  pendiente: { color: PALETTE.principal, fontWeight: '700', marginTop: 8 },
  conflicto: { color: '#B42318', fontWeight: '700', marginTop: 8, lineHeight: 20 },
});
