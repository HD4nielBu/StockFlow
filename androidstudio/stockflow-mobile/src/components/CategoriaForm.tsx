import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  normalizarCodigo,
  validarCategoria,
  type CategoriaFormErrores,
  type CategoriaFormValue,
} from '../domain/validaciones';
import type { Categoria } from '../models/inventario';
import { PALETTE } from '../theme/palette';

type Props = {
  /** Las demás categorías, para avisar de código o nombre repetido. */
  otras: readonly Categoria[];
  valorInicial?: CategoriaFormValue;
  textoBoton: string;
  alGuardar: (valor: CategoriaFormValue) => void;
  /** false en el alta remota: el POST no lleva activo (nace activa). */
  mostrarActivo?: boolean;
  /** true mientras se espera al servidor: bloquea el botón. */
  ocupado?: boolean;
};

const VACIO: CategoriaFormValue = { codigo: '', nombre: '', descripcion: '', activo: true };

/** Formulario controlado de categoría; el padre decide qué acción del reducer despacha. */
export function CategoriaForm({
  otras, valorInicial = VACIO, textoBoton, alGuardar, mostrarActivo = true, ocupado = false,
}: Props) {
  const [form, setForm] = useState<CategoriaFormValue>(valorInicial);
  const [errores, setErrores] = useState<CategoriaFormErrores>({});
  const [intentado, setIntentado] = useState(false);

  function cambiar<K extends keyof CategoriaFormValue>(clave: K, valor: CategoriaFormValue[K]) {
    const siguiente = { ...form, [clave]: valor };
    setForm(siguiente);
    if (intentado) setErrores(validarCategoria(siguiente, otras));
  }

  function guardar() {
    setIntentado(true);
    const encontrados = validarCategoria(form, otras);
    setErrores(encontrados);
    if (Object.keys(encontrados).length !== 0) return;
    alGuardar({
      codigo: normalizarCodigo(form.codigo),
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim(),
      activo: form.activo,
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.etiqueta}>CÓDIGO</Text>
      <TextInput accessibilityLabel="Código" placeholder="CAT-HER" autoCapitalize="characters"
        value={form.codigo} onChangeText={(v) => cambiar('codigo', v)} maxLength={30} style={styles.entrada} />
      {errores.codigo && <Text accessibilityRole="alert" style={styles.error}>{errores.codigo}</Text>}

      <Text style={styles.etiqueta}>NOMBRE</Text>
      <TextInput accessibilityLabel="Nombre" placeholder="Herramientas" value={form.nombre}
        onChangeText={(v) => cambiar('nombre', v)} maxLength={100} style={styles.entrada} />
      {errores.nombre && <Text accessibilityRole="alert" style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.etiqueta}>DESCRIPCIÓN (OPCIONAL)</Text>
      <TextInput accessibilityLabel="Descripción" placeholder="Herramientas manuales y eléctricas"
        value={form.descripcion} onChangeText={(v) => cambiar('descripcion', v)} multiline maxLength={1000}
        style={[styles.entrada, styles.multilinea]} />
      {errores.descripcion && <Text accessibilityRole="alert" style={styles.error}>{errores.descripcion}</Text>}

      {mostrarActivo && (
        <View style={styles.fila}>
          <Text style={styles.etiqueta}>CATEGORÍA ACTIVA</Text>
          <Switch accessibilityLabel="Categoría activa" value={form.activo}
            onValueChange={(v) => cambiar('activo', v)} />
        </View>
      )}

      <Pressable accessibilityRole="button" onPress={guardar} disabled={ocupado}
        style={[styles.boton, ocupado && styles.botonOcupado]}>
        <Text style={styles.botonTexto}>{ocupado ? 'Enviando al servidor…' : textoBoton}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 18, paddingBottom: 50 },
  etiqueta: { fontWeight: '800', color: PALETTE.principal, marginTop: 16, marginBottom: 8 },
  entrada: { backgroundColor: PALETTE.superficie, padding: 13, borderWidth: 1, borderColor: PALETTE.borde,
    borderRadius: 10, color: PALETTE.principal },
  multilinea: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: '#B42318', marginTop: 5, fontSize: 13 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  boton: { marginTop: 24, padding: 17, backgroundColor: PALETTE.acento, borderRadius: 12 },
  botonOcupado: { opacity: 0.6 },
  botonTexto: { textAlign: 'center', color: PALETTE.superficie, fontWeight: '800' },
});
