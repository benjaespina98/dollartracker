import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { detectarPlataforma, esNavegadorEmbebido, type Plataforma } from "../lib/instalacion";

/** Evento de Chromium que habilita el diálogo de instalación; todavía no está en los tipos del DOM. */
interface EventoInstalar extends Event {
  prompt: () => Promise<unknown>;
}

const sinSuscripcion = () => () => {};

function yaEstaInstalada(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    // Safari de iPhone no informa display-mode en versiones viejas
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function useInstalacion() {
  const plataforma = useSyncExternalStore<Plataforma>(
    sinSuscripcion,
    () => detectarPlataforma(navigator.userAgent, navigator.maxTouchPoints),
    () => "escritorio"
  );
  const embebido = useSyncExternalStore(
    sinSuscripcion,
    () => esNavegadorEmbebido(navigator.userAgent),
    () => false
  );
  const abiertaComoApp = useSyncExternalStore(sinSuscripcion, yaEstaInstalada, () => false);
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [recienInstalada, setRecienInstalada] = useState(false);

  useEffect(() => {
    const alOfrecer = (e: Event) => {
      e.preventDefault(); // el botón de la sección reemplaza al aviso del navegador
      setEvento(e as EventoInstalar);
    };
    const alInstalar = () => setRecienInstalada(true);
    window.addEventListener("beforeinstallprompt", alOfrecer);
    window.addEventListener("appinstalled", alInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", alOfrecer);
      window.removeEventListener("appinstalled", alInstalar);
    };
  }, []);

  const instalar = useCallback(() => {
    void evento?.prompt();
    setEvento(null); // el navegador permite usar cada evento una sola vez
  }, [evento]);

  return { plataforma, embebido, instalada: abiertaComoApp || recienInstalada, instalar: evento ? instalar : null };
}
