// La primera tarjeta deslizable (modo fila, en celular) hace un gesto
// automático una sola vez para enseñar que se puede arrastrar para fijar —
// sin esto, el gesto es invisible hasta que alguien lo descubre al azar.
const STORAGE_KEY = "dollartracker-swipe-hint-visto";

export function verSwipeHintVisto(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // Sin localStorage (modo privado, etc.) no hay forma de recordarlo:
    // mejor no insistir con el gesto que mostrarlo en cada carga.
    return true;
  }
}

export function marcarSwipeHintVisto(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // no es crítico si no se puede guardar
  }
}
