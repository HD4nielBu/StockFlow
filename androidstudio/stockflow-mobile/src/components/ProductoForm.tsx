import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  aProductoNuevo,
  validarProducto,
  type ContextoProducto,
  type ProductoFormErrores,
  type ProductoFormValue,
  type ProductoNuevo,
} from '../domain/validaciones';
import type { Categoria, UnidadMedida } from '../models/inventario';
import { PALETTE } from '../theme/palette';

const UNIDADES: readonly UnidadMedida[] = ['UNIDAD', 'CAJA', 'PAQUETE', 'KILOGRAMO', 'LITRO', 'METRO'];

type Props = {
  categorias: readonly Categoria[];
  /** Otros productos y categoría actual: código repetido y regla de categoría inactiva. */
  contexto?: ContextoProducto;
  valorInicial?: ProductoFormValue;
  textoBoton?: string;
  alGuardar: (valor: ProductoNuevo) => void;
  /** true mientras se espera al servidor: bloquea el botón. */
  ocupado?: boolean;
};

const VACIO: ProductoFormValue = {
  categoriaId: null,
  codigo: '',
  nombre: '',
  unidadMedida: 'UNIDAD',
  stockMinimoDefault: '0',
  precioReferencial: '',
};

/** Formulario CONTROLADO; el padre decide si solo muestra o si persiste. */
export function ProductoForm({
  categorias, contexto, valorInicial = VACIO, textoBoton = 'Revisar datos', alGuardar, ocupado = false,
}: Props) {
  const [form, setForm] = useState<ProductoFormValue>(valorInicial);
  const [errores, setErrores] = useState<ProductoFormErrores>({});
  const [intentado, setIntentado] = useState(false);

  function cambiar<K extends keyof ProductoFormValue>(clave: K, valor: ProductoFormValue[K]) {
    const siguiente = { ...form, [clave]: valor };
    setForm(siguiente);
    // Tras el primer intento, los mensajes se recalculan al escribir: desaparecen al corregir
    if (intentado) setErrores(validarProducto(siguiente, categorias, contexto));
  }

  function guardar() {
    setIntentado(true);
    const encontrados = validarProducto(form, categorias, contexto);
    setErrores(encontrados);
    if (Object.keys(encontrados).length !== 0) return;
    alGuardar(aProductoNuevo(form));
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.etiqueta}>CATEGORÍA (OBLIGATORIA)</Text>
      {categorias.map((categoria) => {
        const elegida = form.categoriaId === categoria.id;
        return (
          <Pressable
            key={categoria.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: elegida }}
            onPress={() => cambiar('categoriaId', categoria.id)}
            style={[styles.opcion, elegida && styles.seleccionado]}
          >
            <Text style={styles.texto}>
              {elegida ? '◉ ' : '○ '}
              {categoria.nombre}
              {categoria.activo ? '' : ' (inactiva)'}
            </Text>
          </Pressable>
        );
      })}
      {errores.categoriaId && <Text accessibilityRole="alert" style={styles.error}>{errores.categoriaId}</Text>}

      <Text style={styles.etiqueta}>CÓDIGO</Text>
      <TextInput accessibilityLabel="Código" placeholder="PRD-OFI-003" autoCapitalize="characters"
        value={form.codigo} onChangeText={(v) => cambiar('codigo', v)} maxLength={40} style={styles.entrada} />
      {errores.codigo && <Text accessibilityRole="alert" style={styles.error}>{errores.codigo}</Text>}

      <Text style={styles.etiqueta}>NOMBRE</Text>
      <TextInput accessibilityLabel="Nombre" placeholder="Cuaderno universitario" value={form.nombre}
        onChangeText={(v) => cambiar('nombre', v)} maxLength={140} style={styles.entrada} />
      {errores.nombre && <Text accessibilityRole="alert" style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.etiqueta}>UNIDAD DE MEDIDA</Text>
      <View style={styles.chips}>
        {UNIDADES.map((unidad) => {
          const elegida = form.unidadMedida === unidad;
          return (
            <Pressable key={unidad} accessibilityRole="radio" accessibilityState={{ selected: elegida }}
              onPress={() => cambiar('unidadMedida', unidad)} style={[styles.chip, elegida && styles.seleccionado]}>
              <Text style={styles.texto}>{unidad}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.etiqueta}>STOCK MÍNIMO</Text>
      <TextInput accessibilityLabel="Stock mínimo" placeholder="0" keyboardType="number-pad"
        value={form.stockMinimoDefault} onChangeText={(v) => cambiar('stockMinimoDefault', v)} style={styles.entrada} />
      {errores.stockMinimoDefault && (
        <Text accessibilityRole="alert" style={styles.error}>{errores.stockMinimoDefault}</Text>
      )}

      <Text style={styles.etiqueta}>PRECIO REFERENCIAL (OPCIONAL)</Text>
      <TextInput accessibilityLabel="Precio referencial" placeholder="12.50" keyboardType="decimal-pad"
        value={form.precioReferencial} onChangeText={(v) => cambiar('precioReferencial', v)} style={styles.entrada} />
      {errores.precioReferencial && (
        <Text accessibilityRole="alert" style={styles.error}>{errores.precioReferencial}</Text>
      )}

      <Pressable accessibilityRole="button" onPress={guardar} disabled={ocupado}
        style={[styles.boton, ocupado && styles.botonOcupado]}>
        <Text style={styles.botonTexto}>{ocupado ? 'Enviando al servidor…' : textoBoton}</Text>
      </Pressable>
      <Text style={styles.ayuda}>Validar en el móvil no reemplaza validar en Spring Boot.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 55 },
  etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 16, marginBottom: 8 },
  opcion: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: PALETTE.borde, marginBottom: 7 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: PALETTE.borde },
  seleccionado: { backgroundColor: PALETTE.acentoClaro, borderColor: PALETTE.acento },
  texto: { color: PALETTE.principal },
  entrada: { backgroundColor: PALETTE.superficie, padding: 13, borderWidth: 1, borderColor: PALETTE.borde,
    borderRadius: 10, color: PALETTE.principal },
  error: { color: '#B42318', marginTop: 5, fontSize: 13 },
  boton: { marginTop: 24, padding: 17, backgroundColor: PALETTE.acento, borderRadius: 12 },
  botonOcupado: { opacity: 0.6 },
  botonTexto: { textAlign: 'center', color: PALETTE.superficie, fontWeight: '800' },
  ayuda: { marginTop: 15, color: PALETTE.secundario, lineHeight: 21 },
});
