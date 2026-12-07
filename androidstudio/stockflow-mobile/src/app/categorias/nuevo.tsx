import { useRouter } from 'expo-router';
import { CategoriaForm } from '../../components/CategoriaForm';
import { useInventario } from '../../state/InventarioContext';
import { siguienteId } from '../../state/inventarioReducer';
import { volver } from '../../utils/navegacion';

/** Ruta /categorias/nuevo : alta LOCAL; se pierde al recargar la app. */
export default function NuevaCategoriaScreen() {
  const router = useRouter();
  const { categorias, dispatch } = useInventario();
  return (
    <CategoriaForm
      otras={categorias}
      textoBoton="Crear categoría LOCAL"
      alGuardar={(valor) => {
        dispatch({
          type: 'CATEGORIA_CREAR',
          payload: { id: siguienteId(categorias), ...valor, descripcion: valor.descripcion || null },
        });
        volver(router, '/categorias');
      }}
    />
  );
}
