import { NextResponse, type NextRequest } from "next/server";
import { contenidoQr, qrPng } from "@/lib/qr/qr";

/**
 * GET /api/qr/[codigo]/png — imagen PNG del QR (descarga/impresión).
 *
 * El PNG se genera en servidor con la librería encapsulada en lib/qr/qr.ts. El
 * contenido codificado es la URL ABSOLUTA del dominio definitivo
 * (`https://sir-upsjb.online` + /r/<codigo>): `origenDeQr` descarta el alias
 * legado `*.vercel.app`, que ya no es un destino reportable.
 *
 * Cacheable 1 año: el contenido de un código no cambia (si se rota, cambia el
 * código). El panel añade `?v=<firma del dominio>` a la URL de la imagen, así
 * que al cambiar de dominio la imagen cacheada con el enlace viejo se descarta
 * sola.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo: codigoParam } = await params;
  const codigo = decodeURIComponent(codigoParam).trim().toUpperCase();

  const CODIGO_REGEX = /^([A-Z0-9]+-)+[0-9]{4}$/;
  if (!CODIGO_REGEX.test(codigo)) {
    return NextResponse.json({ error: "Código inválido." }, { status: 400 });
  }

  const png = await qrPng(
    contenidoQr(codigo, `${request.nextUrl.protocol}//${request.nextUrl.host}`)
  );

  return new NextResponse(png as unknown as BodyInit, {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="${codigo}.png"`,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
