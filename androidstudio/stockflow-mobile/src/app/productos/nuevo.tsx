import { useRouter } from 'expo-router';
import { ProductoForm } from '../../components/ProductoForm';
import { useInventario } from '../../state/InventarioContext';
import { siguienteId } from '../../state/inventarioReducer';
import { volver } from '../../utils/navegacion';

/** Ruta /productos/nuevo · GUÍA 06: alta LOCAL; se pierde al recargar la app. */
export default function NuevoProductoScreen() {
  const router = useRouter();
  const { categorias, productos, dispatch } = useInventario();
  return (
    <ProductoForm
      categorias={categorias}
      contexto={{ otros: productos }}
      textoBoton="Guardar producto LOCAL"
      alGuardar={(valor) => {
        // Igual que el backend al crear: sin descripción y activo
        dispatch({
          type: 'PRODUCTO_CREAR',
          payload: { id: siguienteId(productos), ...valor, descripcion: null, activo: true },
        });
        volver(router, '/productos');
      }}
    />
  );
}
