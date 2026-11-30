"""Prepara secretos locales sin imprimirlos y configura Vercel si se solicita."""
import argparse
from pathlib import Path
import re
import secrets
import shutil
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("--configurar-vercel", action="store_true")
args = parser.parse_args()
local = Path(".env.local")
edge = Path(".env.supabase-secrets.local")

def leer(path):
    texto = path.read_text(encoding="utf-8-sig") if path.exists() else ""
    valores = dict(re.findall(r"^([A-Z_][A-Z_0-9]*)=(.*)$", texto, re.M))
    return texto, {k: v.strip().strip('\"\'') for k, v in valores.items()}

texto_local, valores_local = leer(local)
texto_edge, valores_edge = leer(edge)
existentes = [v for v in [valores_local.get("SIR_BACKEND_SECRET"), valores_edge.get("SIR_BACKEND_SECRET")] if v]
if len(set(existentes)) > 1:
    raise SystemExit("Los secretos locales no coinciden. No se modificó la configuración.")
backend = existentes[0] if existentes else secrets.token_hex(32)
if len(backend) < 32:
    raise SystemExit("El secreto existente requiere al menos 32 caracteres. No se modificó.")

def agregar(path, texto, nombre, valor):
    linea = f"{nombre}={valor}"
    if re.search(rf"^{nombre}=", texto, re.M):
        texto = re.sub(rf"^{nombre}=.*$", lambda _: linea, texto, flags=re.M)
    else:
        texto = texto.rstrip() + "\n" + linea + "\n"
    path.write_text(texto, encoding="utf-8")
    return texto

agregar(local, texto_local, "SIR_BACKEND_SECRET", backend)
texto_edge = agregar(edge, texto_edge, "SIR_BACKEND_SECRET", backend)
for nombre in ["RESEND_API_KEY", "OTP_REMITENTE"]:
    if nombre not in valores_edge:
        texto_edge = agregar(edge, texto_edge, nombre, "")
print("Secreto de Vercel preparado en archivos .env locales excluidos de Git y del despliegue.")
print("El proveedor de correo sigue pendiente; no se añadieron credenciales ficticias.")
subprocess.run([shutil.which("node.exe") or shutil.which("node"), "scripts/preparar-clave-publica-backend.mjs"], check=True)

if args.configurar_vercel:
    npx = shutil.which("npx.cmd") or shutil.which("npx")
    if not npx:
        raise SystemExit("npx no está disponible.")
    resultado = subprocess.run([npx, "--yes", "vercel", "env", "add", "SIR_BACKEND_SECRET",
        "--environment", "production", "--sensitive", "--yes"],
        input=backend, text=True, capture_output=True)
    print((resultado.stdout + resultado.stderr).replace(backend, "[secreto oculto]"))
    raise SystemExit(resultado.returncode)
