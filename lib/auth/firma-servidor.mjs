import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';

/** @param {string} secreto */
function clavePrivada(secreto) {
  if (secreto.length<32) throw new Error('Configura un secreto de backend de al menos 32 caracteres.');
  const semilla=createHash('sha256').update(secreto).digest();
  // RFC 8410: PKCS#8 Ed25519 con una semilla privada de 32 bytes.
  return createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),semilla]),format:'der',type:'pkcs8'});
}
/** @param {string} secreto */
export function clavePublicaBackend(secreto) {
  const jwk=createPublicKey(clavePrivada(secreto)).export({format:'jwk'});
  return Buffer.from(jwk.x ?? '', 'base64url').toString('base64');
}
/** @param {string} secreto @param {string} mensaje */
export function firmarBackend(secreto,mensaje) {
  return sign(null,Buffer.from(mensaje),clavePrivada(secreto)).toString('hex');
}
