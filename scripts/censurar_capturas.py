# -*- coding: utf-8 -*-
"""Aplica difuminado (pixelado + gaussiano) a regiones con datos personales
segun documentacion/evidencias/manifiesto_censura.json. Idempotente: trabaja
sobre copias *_cen.png para no degradar los originales."""
import json
import os
from PIL import Image, ImageFilter, ImageDraw

BASE = os.path.dirname(os.path.abspath(__file__))
EV = os.path.normpath(os.path.join(BASE, "..", "documentacion", "evidencias"))

with open(os.path.join(EV, "manifiesto_censura.json"), encoding="utf-8") as f:
    mf = json.load(f)

STD = mf["cajas_estandar"]
HEADERS = mf["archivos"]
EXTRAS = mf["archivos_con_cajas_extra"]


def pixel_blur(img, box, scale=14, radius=8):
    x, y, w, h = box["x"], box["y"], box["w"], box["h"]
    # ampliar levemente la caja para cubrir bordes del texto
    pad = 4
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(img.width, x + w + pad), min(img.height, y + h + pad)
    if x1 <= x0 or y1 <= y0:
        return False
    region = img.crop((x0, y0, x1, y1))
    small = region.resize((max(1, region.width // scale), max(1, region.height // scale)), Image.LANCZOS)
    big = small.resize(region.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(radius))
    img.paste(big, (x0, y0))
    return True


procesados = 0
detalle = []

def process(fname, boxes):
    global procesados
    src = os.path.join(EV, fname)
    if not os.path.exists(src):
        detalle.append(f"FALTA: {fname}")
        return
    img = Image.open(src).convert("RGB")
    n = 0
    for b in boxes:
        if pixel_blur(img, b):
            n += 1
    out = os.path.join(EV, fname.replace(".png", "_cen.png"))
    img.save(out, optimize=True)
    procesados += 1
    detalle.append(f"OK ({n} cajas): {fname}")

# 1) archivos con solo header censurable
for grupo, nombre_caja in [("header_admin", "header_admin"), ("header_publico", "header_publico"), ("header_tecnico", "header_tecnico")]:
    for fname in HEADERS.get(grupo, []):
        process(fname, [STD[nombre_caja]])

# 2) archivos con cajas extra
for fname, spec in EXTRAS.items():
    boxes = [STD[spec["header"]]] if spec.get("header") else []
    boxes += spec.get("extra", [])
    process(fname, boxes)

with open(os.path.join(EV, "censura_resultado.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(detalle))

print(f"Archivos procesados: {procesados}")
for d in detalle:
    print(" ", d)
