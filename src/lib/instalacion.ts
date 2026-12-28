export type Plataforma = "iphone" | "android" | "escritorio";

/** El iPad se presenta como Mac: lo delata la pantalla táctil. */
export function detectarPlataforma(userAgent: string, puntosTactiles: number): Plataforma {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && puntosTactiles > 1)) return "iphone";
  if (/Android/.test(userAgent)) return "android";
  return "escritorio";
}

/** El navegador que abren Instagram y Facebook al tocar un enlace: desde ahí no se puede instalar. */
export function esNavegadorEmbebido(userAgent: string): boolean {
  return /Instagram|FBAN|FBAV/.test(userAgent);
}
