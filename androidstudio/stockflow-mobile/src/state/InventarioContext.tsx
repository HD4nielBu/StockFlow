import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import {
  initialInventarioState,
  inventarioReducer,
  type InventarioAction,
  type InventarioState,
} from './inventarioReducer';

type InventarioContextValue = InventarioState & { dispatch: Dispatch<InventarioAction> };

const InventarioContext = createContext<InventarioContextValue | null>(null);

/** Un único estado para todas las pantallas: lo que cambia una, lo ven las demás. */
export function InventarioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(inventarioReducer, initialInventarioState);
  return <InventarioContext.Provider value={{ ...state, dispatch }}>{children}</InventarioContext.Provider>;
}

export function useInventario(): InventarioContextValue {
  const contexto = useContext(InventarioContext);
  if (!contexto) throw new Error('useInventario requiere InventarioProvider en _layout.tsx');
  return contexto;
}
