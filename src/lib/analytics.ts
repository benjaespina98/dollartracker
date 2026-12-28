// Minimización de datos para Vercel Web Analytics: antes de enviar una visita se
// quitan los parámetros y el fragmento de la dirección, que un enlace ajeno
// podría traer con cualquier cosa adentro. Se conservan los utm_*, que sirven
// para medir de qué campaña viene una visita.
export function limpiarUrl<T extends { url: string }>(evento: T): T {
  const url = new URL(evento.url);
  for (const clave of [...url.searchParams.keys()]) {
    if (!clave.startsWith("utm_")) url.searchParams.delete(clave);
  }
  url.hash = "";
  return { ...evento, url: url.toString() };
}
