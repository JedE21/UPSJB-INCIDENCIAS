/** @param {unknown} valor */
export function normalizarInstitucional(valor) {
  if (typeof valor !== "string") return null;
  const correo = valor.trim().toLowerCase();
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@upsjb\.edu\.pe$/.test(correo)
    && correo.length <= 254 && !correo.startsWith(".")
    && !correo.includes("..") && !correo.includes(".@") ? correo : null;
}

export function generarOtp() {
  const limite = 4294000000; // Múltiplo de un millón; rechazo evita sesgo modular.
  let n;
  do { n = crypto.getRandomValues(new Uint32Array(1))[0]; } while (n >= limite);
  return String(n % 1000000).padStart(6, "0");
}

/** @param {string} secreto @param {string} mensaje */
export async function hmac(secreto, mensaje) {
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(mensaje));
  return Array.from(new Uint8Array(firma), b => b.toString(16).padStart(2,"0")).join("");
}

/** @param {string} secreto @param {string} mensaje @param {string} firma */
export async function verificarFirma(secreto, mensaje, firma) {
  if (!/^[a-f0-9]{64}$/.test(firma)) return false;
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", clave,
    Uint8Array.from(firma.match(/../g) ?? [], b => parseInt(b,16)), new TextEncoder().encode(mensaje));
}
