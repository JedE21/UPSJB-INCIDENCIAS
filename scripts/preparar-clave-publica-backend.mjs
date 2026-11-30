import nextEnv from '@next/env';
import {writeFile} from 'node:fs/promises';
import {clavePublicaBackend} from '../lib/auth/firma-servidor.mjs';
nextEnv.loadEnvConfig(process.cwd());
const publica=clavePublicaBackend(process.env.SIR_BACKEND_SECRET ?? '');
await writeFile('supabase/functions/_shared/backend-public-key.mjs',
  '// Clave PÚBLICA Ed25519 del backend SIR UPSJB. No contiene secretos.\n'+
  `export const BACKEND_PUBLIC_KEY = ${JSON.stringify(publica)};\n`);
console.log('Clave pública de verificación preparada; la clave privada permanece en Vercel.');
