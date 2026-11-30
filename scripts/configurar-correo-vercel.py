"""Configura el correo solo en servidor, sin imprimir valores ni pasarlos en argv."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess

p=argparse.ArgumentParser()
p.add_argument('--configurar-vercel',action='store_true')
p.add_argument('--actualizar-existentes',action='store_true')
args=p.parse_args()
valores={}
for ruta in [Path('.env.local'),Path('.env.supabase-secrets.local')]:
    if ruta.exists():
        for k,v in re.findall(r'^([A-Z_][A-Z_0-9]*)=(.*)$',ruta.read_text(encoding='utf-8-sig'),re.M):
            v=v.strip().strip('\"\'')
            if v:valores[k]=v
api=valores.get('RESEND_API_KEY','')
remitente=valores.get('OTP_REMITENTE','')
if not api.startswith('re_') or len(api)<16:
    raise SystemExit('Completa RESEND_API_KEY con la credencial real del proveedor aprobado en .env.supabase-secrets.local.')
if '\n' in remitente or '\r' in remitente or not re.search(r'[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+',remitente):
    raise SystemExit('Completa OTP_REMITENTE con un remitente verificado por el proveedor.')
local=Path('.env.local')
texto=local.read_text(encoding='utf-8-sig')
for k,v in [('RESEND_API_KEY',api),('OTP_REMITENTE',remitente)]:
    linea=f'{k}={v}'
    texto=re.sub(rf'^{k}=.*$',lambda _:linea,texto,flags=re.M) if re.search(rf'^{k}=',texto,re.M) else texto.rstrip()+'\n'+linea+'\n'
local.write_text(texto,encoding='utf-8')
if args.configurar_vercel:
    proyecto=json.loads(Path('.vercel/project.json').read_text(encoding='utf-8-sig'))
    if proyecto.get('projectId')!='prj_txePtYeJJAOoFfRqHsT3yP03XlJu':
        raise SystemExit('El proyecto Vercel enlazado no es SIR UPSJB. No se subieron secretos.')
    npx=shutil.which('npx.cmd') or shutil.which('npx')
    for k in ['RESEND_API_KEY','OTP_REMITENTE']:
        cmd=[npx,'--yes','vercel','env','add',k,'--environment','production','--sensitive','--yes']
        if args.actualizar_existentes:cmd.append('--force')
        r=subprocess.run(cmd,input=valores[k],text=True,capture_output=True)
        mensaje=r.stdout+r.stderr
        for secreto in [api,remitente]:mensaje=mensaje.replace(secreto,'[valor oculto]')
        print(mensaje)
        if r.returncode:raise SystemExit(r.returncode)
print('Correo configurado sin mostrar credenciales. Requiere redesplegar Vercel.')
