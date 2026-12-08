import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert } from 'react-native';
import { CategoriaForm } from '../../../components/CategoriaForm';
import { categoriasApi } from '../../../infra/http/categoriasApi';
import type { CategoriaFormValue } from '../../../domain/validaciones';
import { volver } from '../../../utils/navegacion';

/** Ruta /remoto/categorias/nuevo : POST /api/categorias (201). */
export default function NuevaCategoriaRemotaScreen() {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  async function guardar(valor: CategoriaFormValue) {
    if (guardando) return;
    setGuardando(true);
    try {
      await categoriasApi.crear({ codigo: valor.codigo, nombre: valor.nombre, descripcion: valor.descripcion || null });
      volver(router, '/remoto/categorias');
    } catch (e) {
      Alert.alert('No se guardó', e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setGuardando(false); // N12: nunca queda "cargando"
    }
  }

  // otras=[]: código y nombre repetidos los decide el servidor (409)
  return (
    <CategoriaForm otras={[]} mostrarActivo={false} ocupado={guardando}
      textoBoton="Guardar en PostgreSQL" alGuardar={(v) => void guardar(v)} />
  );
}
