export const siteConfig = {
  name: "SIR-UPSJB",
  shortName: "SIR",
  institution: "Universidad Privada San Juan Bautista",
  branch: "Filial Ica",
  title: "Sistema de Incidencias",
  description:
    "Sistema Integral de Registro, Atención y Seguimiento de Incidencias de la Universidad Privada San Juan Bautista — Filial Ica.",
} as const;

/** Dominio definitivo del sistema (producción): único origen válido en un QR. */
export const DOMINIO_SITIO = "https://sir-upsjb.online";

/** Alias automático de Vercel: antecedente documentado, ya no es URL canónica. */
const HOST_LEGADO = /\.vercel\.app$/i;

/** Origen absoluto sin espacios y sin la barra final. */
export function normalizarOrigen(valor: string): string {
  return valor.trim().replace(/\/+$/, "");
}

/** ¿El origen es el alias heredado `*.vercel.app` (descatalogado)? */
export function esHostLegado(valor: string): boolean {
  try {
    return HOST_LEGADO.test(new URL(valor).hostname);
  } catch {
    return true;
  }
}

/**
 * URL canónica del despliegue: metadataBase, sitemap y origen de los QR.
 * La definición del dominio está en `NEXT_PUBLIC_SITE_URL`.
 *
 * · Producción: `DOMINIO_SITIO` aunque la variable apuntara al alias heredado
 *   `*.vercel.app` (el dominio propio manda).
 * · Desarrollo: se conserva `http://localhost:3000` si no hay variable.
 */
export function urlSitio(): string {
  const configurado = normalizarOrigen(process.env.NEXT_PUBLIC_SITE_URL ?? "");

  if (configurado && !esHostLegado(configurado)) return configurado;
  if (configurado) return DOMINIO_SITIO;
  return process.env.NODE_ENV === "production"
    ? DOMINIO_SITIO
    : "http://localhost:3000";
}
