import type { Href, useRouter } from 'expo-router';

/**
 * Vuelve a la pantalla anterior, que ya muestra el estado actualizado.
 * replace() la dejaría duplicada en la pila. Sin historial (se entró por un enlace),
 * replace evita quedar atrapado.
 */
export function volver(router: ReturnType<typeof useRouter>, destinoSiNoHayHistorial: Href) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(destinoSiNoHayHistorial);
  }
}
