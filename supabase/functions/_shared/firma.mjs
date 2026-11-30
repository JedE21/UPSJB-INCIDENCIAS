/** @param {string} publica @param {string} mensaje @param {string} firma */
export async function verificarFirmaPublica(publica,mensaje,firma) {
  if (!/^[0-9a-f]{128}$/.test(firma)) return false;
  try {
    const raw=Uint8Array.from(atob(publica),c=>c.charCodeAt(0));
    const clave=await crypto.subtle.importKey('raw',raw,{name:'Ed25519'},false,['verify']);
    return await crypto.subtle.verify('Ed25519',clave,
      Uint8Array.from(firma.match(/../g) ?? [],b=>parseInt(b,16)),new TextEncoder().encode(mensaje));
  } catch {return false;}
}
