/**
 * GENERACIÓN DE CÓDIGOS QR · SIR-UPSJB (módulo QR)
 *
 * Encapsula la librería `qrcode`: ningún otro módulo del proyecto la importa
 * directamente. El QR codifica la URL absoluta <dominio>/r/<codigo>: la RUTA es
 * estable (D6 del diseño de BD) y el DOMINIO es el definitivo del sistema.
 *
 * DOMINIO VIGENTE: https://sir-upsjb.online. El alias automático de Vercel
 * (`*.vercel.app`) quedó como antecedente documentado y ya NO es un destino
 * reportable: un QR impreso con ese host deja de abrir el formulario en cuanto
 * el proyecto se apunta al dominio propio. `origenDeQr` lo descarta de forma
 * explícita, aunque `NEXT_PUBLIC_SITE_URL` siguiera apuntando ahí.
 */

import QRCode from "qrcode";
import { DOMINIO_SITIO, esHostLegado, normalizarOrigen } from "@/lib/site";

/** Prefijo fijo de la ruta de destino (url_destino del esquema). */
export const PREFIJO_RUTA_QR = "/r/";

/** URL pública que codifica el QR (ruta estable de la app). */
export function urlDeQr(codigo: string): string {
  return `${PREFIJO_RUTA_QR}${encodeURIComponent(codigo)}`;
}

/**
 * Origen absoluto que se codifica dentro del QR. Precedencia:
 *  1. `NEXT_PUBLIC_SITE_URL`, si está configurado y NO es `*.vercel.app`
 *     (en producción: https://sir-upsjb.online).
 *  2. El host de la petición, si NO es `*.vercel.app` — conserva el origen de
 *     desarrollo local para poder escanear y probar el flujo en localhost.
 *  3. `DOMINIO_SITIO`: ningún QR se genera ya con el alias antiguo.
 */
export function origenDeQr(origenPeticion?: string): string {
  const configurado = normalizarOrigen(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  const peticion = origenPeticion ? normalizarOrigen(origenPeticion) : "";

  if (configurado && !esHostLegado(configurado)) return configurado;
  if (peticion && !esHostLegado(peticion)) return peticion;
  return DOMINIO_SITIO;
}

/** Host que llevan los QR de este despliegue (para mostrarlo en el panel). */
export function dominioDeQr(origenPeticion?: string): string {
  return new URL(origenDeQr(origenPeticion)).hostname;
}

/**
 * Firma corta y determinista del dominio codificado en los QR.
 *
 * El PNG se sirve cacheable 1 año porque el contenido de un código no cambia
 * (si se rota, cambia el código). El panel añade `?v=<firma>` a la URL de la
 * imagen: al cambiar el dominio impreso cambia la URL, y el navegador descarta
 * solo la imagen cacheada con el enlace viejo, sin vaciar cachés ni reimprimir
 * desde cero.
 */
export function versionDeQr(): string {
  const texto = origenDeQr();
  let h = 5381;
  for (let i = 0; i < texto.length; i += 1) {
    h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

/** Contenido absoluto que se imprime dentro del QR (origen + /r/<codigo>). */
export function contenidoQr(codigo: string, origenPeticion?: string): string {
  return `${origenDeQr(origenPeticion)}${urlDeQr(codigo)}`;
}

/** Data URL PNG (para <img> en la vista previa del panel). */
export async function qrDataUrl(contenido: string): Promise<string> {
  return QRCode.toDataURL(contenido, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 512,
  });
}

/** PNG como Uint8Array (para descarga e impresión). */
export async function qrPng(contenido: string): Promise<Uint8Array> {
  return QRCode.toBuffer(contenido, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 512,
  });
}
