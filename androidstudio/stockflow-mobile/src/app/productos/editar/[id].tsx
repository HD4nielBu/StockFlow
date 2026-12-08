import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '../../../components/EmptyState';
import { ProductoForm } from '../../../components/ProductoForm';
import { aProductoFormValue } from '../../../domain/validaciones';
import { useInventario } from '../../../state/InventarioContext';
import { volver } from '../../../utils/navegacion';
import { leerIdPositivo } from '../../../utils/routeParams';

/** Ruta /productos/editar/[id] : edición LOCAL; permite reasignar la categoría (cambia la FK). */
export default function EditarProductoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { categorias, productos, dispatch } = useInventario();
  const producto = productos.find((p) => p.id === leerIdPositivo(id));

  if (!producto) {
    return (
      <View style={styles.contenido}>
        <EmptyState mensaje="No se encontró el producto que quieres editar." />
      </View>
    );
  }

  return (
    <ProductoForm
      categorias={categorias}
      contexto={{
        otros: productos.filter((p) => p.id !== producto.id),
        categoriaActualId: producto.categoriaId,
      }}
      valorInicial={aProductoFormValue(producto)}
      textoBoton="Guardar cambios LOCALES"
      alGuardar={(valor) => {
        // El formulario no edita descripción ni estado: se conservan los que tenía
        dispatch({
          type: 'PRODUCTO_EDITAR',
          payload: { ...producto, ...valor },
        });
        volver(router, { pathname: '/productos/[id]', params: { id: String(producto.id) } });
      }}
    />
  );
}

const styles = StyleSheet.create({ contenido: { padding: 18 } });
