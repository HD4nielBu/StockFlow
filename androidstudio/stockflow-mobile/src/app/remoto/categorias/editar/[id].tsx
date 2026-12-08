import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { CategoriaForm } from '../../../../components/CategoriaForm';
import type { CategoriaFormValue } from '../../../../domain/validaciones';
import { categoriasApi, type CategoriaDto } from '../../../../infra/http/categoriasApi';
import { volver } from '../../../../utils/navegacion';
import { leerIdPositivo } from '../../../../utils/routeParams';

/** Ruta /remoto/categorias/editar/[id] : GET para precargar y PUT /api/categorias/{id}. */
export default function EditarCategoriaRemotaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const idNumerico = leerIdPositivo(id);
  const [categoria, setCategoria] = useState<CategoriaDto | null>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!idNumerico) { setError('El ID de la ruta no es válido.'); return; }
    let activo = true;
    categoriasApi.obtener(idNumerico)
      .then((c) => { if (activo) setCategoria(c); })
      .catch((e) => { if (activo) setError(e instanceof Error ? e.message : 'Error inesperado'); });
    return () => { activo = false; };
  }, [idNumerico]);

  async function guardar(valor: CategoriaFormValue) {
    if (!categoria || guardando) return;
    setGuardando(true);
    try {
      // shortcut: sin campo version en el backend, gana la última edición (P08 de la guía no aplica)
      await categoriasApi.editar(categoria.id, { ...valor, descripcion: valor.descripcion || null });
      volver(router, { pathname: '/remoto/categorias/[id]', params: { id: String(categoria.id) } });
    } catch (e) {
      Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setGuardando(false);
    }
  }

  if (error) return <View style={styles.centro}><Text accessibilityRole="alert" style={styles.error}>{error}</Text></View>;
  if (!categoria) return <View style={styles.centro}><ActivityIndicator size="large" /></View>;
  return (
    <CategoriaForm
      otras={[]}
      ocupado={guardando}
      valorInicial={{ codigo: categoria.codigo, nombre: categoria.nombre,
        descripcion: categoria.descripcion ?? '', activo: categoria.activo }}
      textoBoton="Guardar cambios en PostgreSQL"
      alGuardar={(v) => void guardar(v)}
    />
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, padding: 20, justifyContent: 'center' },
  error: { color: '#B42318', textAlign: 'center', lineHeight: 22 },
});
