import { PALETTE } from './palette';

/** Encabezado común de las pilas (raíz y área remota). */
export const ENCABEZADO = {
  headerStyle: { backgroundColor: PALETTE.principal },
  headerTintColor: PALETTE.superficie,
  headerTitleStyle: { fontWeight: 'bold' as const },
  contentStyle: { backgroundColor: PALETTE.fondo },
};
