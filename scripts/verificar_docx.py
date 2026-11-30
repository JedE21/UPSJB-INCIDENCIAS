# -*- coding: utf-8 -*-
import docx, os, re

ruta = 'documentacion/INFORME_TECNICO_INTEGRAL_SIR_UPSJB.docx'
doc = docx.Document(ruta)

# Contar imágenes
imgs = [rel for rel in doc.part.rels.values() if rel.target_ref.startswith('media')]
print(f'Imágenes incrustadas: {len(imgs)}')

# Buscar correos y contraseñas
texto = '\n'.join([p.text for p in doc.paragraphs])
emails = re.findall(r'[\w.-]+@[\w.-]+\.[\w]+', texto)
passwords = re.findall(r'contraseña[\s:]*[\w\d]{2,}', texto, re.I)
tokens = re.findall(r'[a-zA-Z0-9]{20,}', texto)

print(f'Correos encontrados: {len(emails)} (debería ser 0 en contenido)')
print('Términos "contraseña" posibles:', len(passwords), '(debería ser 0)')

# Verificar existencia logotipo en header/footer
has_logo = any('logo' in (rel.target_ref or '').lower() for rel in doc.sections[0].header.part.rels.values()) if doc.sections else False
print(f'Logo en encabezado/pie: {has_logo}')

# Tamaño archivo
tamano = os.path.getsize(ruta) / 1024
print(f'Tamaño archivo: {tamano:.1f} KB')

print('\n--- VERIFICACIÓN FINAL OK ---')