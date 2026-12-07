import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { CategoriaForm } from '../../../components/CategoriaForm';
import { EmptyState } from '../../../components/EmptyState';
import { useInventario } from '../../../state/InventarioContext';
import { volver } from '../../../utils/navegacion';
import { leerIdPositivo } from '../../../utils/routeParams';

/** Ruta /categorias/editar/[id] : edición LOCAL de la misma categoría (mismo id). */
export default function EditarCategoriaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { categorias, dispatch } = useInventario();
  const categoria = categorias.find((c) => c.id === leerIdPositivo(id));

  if (!categoria) {
    return (
      <View style={styles.contenido}>
        <EmptyState mensaje="No se encontró la categoría que quieres editar." />
      </View>
    );
  }

  return (
    <CategoriaForm
      otras={categorias.filter((c) => c.id !== categoria.id)}
      valorInicial={{
        codigo: categoria.codigo,
        nombre: categoria.nombre,
        descripcion: categoria.descripcion ?? '',
        activo: categoria.activo,
      }}
      textoBoton="Guardar cambios LOCALES"
      alGuardar={(valor) => {
        dispatch({
          type: 'CATEGORIA_EDITAR',
          payload: { id: categoria.id, ...valor, descripcion: valor.descripcion || null },
        });
        volver(router, { pathname: '/categorias/[id]', params: { id: String(categoria.id) } });
      }}
    />
  );
}

const styles = StyleSheet.create({ contenido: { padding: 18 } });
