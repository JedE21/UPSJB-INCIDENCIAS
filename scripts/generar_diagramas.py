# -*- coding: utf-8 -*-
"""Genera 5 diagramas del informe SIR-UPSJB con matplotlib, usando la paleta
institucional verificada en app/globals.css:
  rojo UPSJB #E01B17 / #FF3936, fondo claro #FFFFFF, gris #3F3F3F, claro #F3ECEC.
Salida: documentacion/evidencias/diagramas/D1..D5.png (200 dpi)."""
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
from matplotlib.lines import Line2D

ROJO = "#E01B17"
ROJO_CLARO = "#FF3936"
ROJO_SUAVE = "#FDECEB"
GRIS_OSCURO = "#3F3F3F"
GRIS_MEDIO = "#7A7A7A"
GRIS_CLARO = "#F3ECEC"
BORDE = "#D9CFCF"
OK = "#1F7A33"
WARN = "#B26A00"

plt.rcParams["font.family"] = "DejaVu Sans"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "documentacion", "evidencias", "diagramas")
OUT = os.path.normpath(OUT)
os.makedirs(OUT, exist_ok=True)


def caja(ax, x, y, w, h, texto, fc, ec, fs=9, tc="#1C1010", bold=False, lw=1.2, radius=0.02):
    p = FancyBboxPatch((x, y), w, h, boxstyle=f"round,pad=0.004,rounding_size={radius}",
                       fc=fc, ec=ec, lw=lw, zorder=3)
    ax.add_patch(p)
    ax.text(x + w / 2, y + h / 2, texto, ha="center", va="center", fontsize=fs,
            color=tc, fontweight="bold" if bold else "normal", zorder=4, linespacing=1.25)


def flecha(ax, x1, y1, x2, y2, color=GRIS_MEDIO, estilo="-|>", lw=1.4, ls="solid", rad=0.0):
    a = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle=estilo, mutation_scale=13,
                        color=color, lw=lw, linestyle=ls, zorder=2,
                        connectionstyle=f"arc3,rad={rad}")
    ax.add_patch(a)


def lienzo(w, h):
    fig, ax = plt.subplots(figsize=(w, h), dpi=200)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    return fig, ax


def guardar(fig, nombre):
    ruta = os.path.join(OUT, nombre)
    fig.savefig(ruta, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("OK", ruta)


# ---------- D1: Flujo de navegación general ----------
fig, ax = lienzo(11, 6.2)
caja(ax, 38, 88, 24, 8, "Usuario público\n(sin sesión)", GRIS_CLARO, BORDE, bold=True)
caja(ax, 4, 66, 20, 10, "Inicio /\n(landing pública)", "white", BORDE)
caja(ax, 27, 66, 20, 10, "Reportar incidencia\n(/reportar)", "white", BORDE)
caja(ax, 50, 66, 20, 10, "Consultar incidencia\n(/seguimiento)", "white", BORDE)
caja(ax, 73, 66, 20, 10, "Información\n(/informacion)", "white", BORDE)
caja(ax, 36, 44, 28, 9, "QR de ambiente /r/<codigo>\nICA-<edificio>-<ambiente>-NNNN", ROJO_SUAVE, ROJO, tc=GRIS_OSCURO)
caja(ax, 38, 24, 24, 8, "Login institucional (/login)", GRIS_CLARO, BORDE, bold=True)
caja(ax, 8, 8, 24, 9, "Panel TÉCNICO\n/tecnico/...", "white", OK, tc=GRIS_OSCURO, lw=1.6)
caja(ax, 38, 8, 24, 9, "Panel ADMINISTRADOR\n/admin/...", ROJO_SUAVE, ROJO, tc=GRIS_OSCURO, lw=1.6)
caja(ax, 68, 8, 24, 9, "Experiencia reportante\n/mis-incidencias · /perfil", "white", BORDE)
flecha(ax, 42, 88, 20, 77)
flecha(ax, 50, 88, 37, 77)
flecha(ax, 54, 88, 57, 77)
flecha(ax, 62, 88, 80, 77)
flecha(ax, 50, 66, 50, 53, color=ROJO, lw=1.6)
ax.text(88, 59, "escaneo sin sesión:\nse exige iniciar sesión\n(observado en producción)", fontsize=7.5, color=GRIS_MEDIO, ha="center")
ax.plot([61.5, 74], [53.5, 59.6], color=GRIS_MEDIO, lw=0.8)
flecha(ax, 46, 44, 48, 33, color=ROJO, lw=1.6)
flecha(ax, 44, 24, 20, 18)
flecha(ax, 50, 24, 50, 18)
flecha(ax, 56, 24, 80, 18)
ax.text(97, 95, "D1 · Navegación general observada", fontsize=9, color=GRIS_OSCURO, ha="right", fontweight="bold")
guardar(fig, "D1_navegacion_general.png")

# ---------- D2: Módulos del panel administrador ----------
fig, ax = lienzo(11, 6.4)
caja(ax, 30, 84, 40, 7, "Panel /admin — SUPER ADMINISTRADOR", ROJO, ROJO, fs=10, tc="white", bold=True)
modulos = [
    ("Dashboard\nKPIs y SLA", "Incidencias\n(ABM + estados)", "Usuarios\n(roles y estado)", "Roles y\npermisos", "Notificaciones\n+ preferencias"),
    ("Infraestructura\n(8 catálogos)", "Equipos\n(7 catálogos)", "Códigos QR\n(activar/rotar)", "Organización\n(áreas, técnicos)", "Configuración\ny SLA"),
    ("Catálogo UI\n(temas)", "Reportes y\nanalítica", "Auditoría\n(append-only)", "Mis incidencias\n(como reportante)", "Mi perfil"),
]
xs = [2, 21.6, 41.2, 60.8, 80.4]
W = 17.6
for fila, grupo in enumerate(modulos):
    y = 66 - fila * 19
    for i, texto in enumerate(grupo):
        caja(ax, xs[i], y, W, 12, texto, "white" if fila else GRIS_CLARO, BORDE, fs=8)
flecha(ax, 50, 84, 50, 79, color=ROJO)
ax.text(2, 95, "D2 · Mapa de módulos del panel administrador (menú lateral observado)", fontsize=9, color=GRIS_OSCURO, ha="left", fontweight="bold")
ax.text(50, 12, "15 accesos del menú lateral ADMINISTRACIÓN + acceso al panel usuario", fontsize=8, color=GRIS_MEDIO, ha="center")
guardar(fig, "D2_modulos_admin.png")

# ---------- D3: Flujo de autenticación ----------
fig, ax = lienzo(11, 5.8)
pasos = [
    (2, "1. /login\ncorreo + contraseña", GRIS_CLARO, BORDE),
    (22, "2. Supabase Auth\nvalida credencial", GRIS_CLARO, BORDE),
    (42, "3. Perfil + roles\n(usuarios_roles)", GRIS_CLARO, BORDE),
    (62, "4. homeDeRoles()\nredirige al panel", GRIS_CLARO, BORDE),
    (82, "5. Guards\npanel vs rol", ROJO_SUAVE, ROJO),
]
for x, t, fc, ec in pasos:
    caja(ax, x, 55, 16, 11, t, fc, ec, fs=8.5, bold=False)
for x1, x2 in [(18.4, 21.6), (38.4, 41.6), (58.4, 61.6), (78.4, 81.6)]:
    flecha(ax, x1, 60.5, x2, 60.5, color=GRIS_MEDIO)
caja(ax, 8, 20, 26, 12, "ADMINISTRADOR\n→ /admin/...\n(además puede visitar\ncualquier panel)", ROJO_SUAVE, ROJO, fs=8)
caja(ax, 40, 20, 24, 12, "TÉCNICO\n→ /tecnico/...\nsolo panel técnico", "white", OK, fs=8, lw=1.5)
caja(ax, 70, 20, 26, 12, "Reportante (estudiante,\ndocente, etc.)\n→ /mis-incidencias", "white", BORDE, fs=8)
flecha(ax, 10, 55, 14, 33)
flecha(ax, 52, 55, 50, 33)
flecha(ax, 90, 55, 84, 33)
caja(ax, 30, 2, 40, 9, "Sesión inválida / ruta sin sesión → /login\nCierre de sesión → /login?cerrado=1 (observado)", GRIS_CLARO, BORDE, fs=8)
ax.text(2, 92, "D3 · Flujo de autenticación y enruteo por rol (según proxy.ts y sesiones observadas)", fontsize=9, color=GRIS_OSCURO, ha="left", fontweight="bold")
guardar(fig, "D3_flujo_login.png")

# ---------- D4: Ciclo de vida de la incidencia ----------
fig, ax = lienzo(11.5, 5.2)
estados = [
    (2, "Pendiente", "white", BORDE),
    (18, "Asignada", "white", BORDE),
    (34, "En proceso", GRIS_CLARO, BORDE),
    (50, "En espera", "white", BORDE),
    (66, "Resuelta", ROJO_SUAVE, ROJO),
    (84, "Cerrada", GRIS_CLARO, BORDE),
]
for x, t, fc, ec in estados:
    caja(ax, x, 55, 14, 10, t, fc, ec, fs=9, bold=True)
for x1, x2 in [(16.4, 17.6), (32.4, 33.6), (48.4, 49.6), (64.4, 65.6), (80.4, 83.6)]:
    flecha(ax, x1, 60, x2, 60)
caja(ax, 6, 20, 20, 9, "Reporte público\n(por QR o /reportar)", GRIS_CLARO, BORDE, fs=8.5)
flecha(ax, 14, 29, 8.5, 54, color=GRIS_MEDIO, rad=0.25)
caja(ax, 30, 20, 22, 9, "Aceptación del técnico\n(asignación activa)", "white", OK, fs=8.5, lw=1.4)
flecha(ax, 41, 29, 26, 54, color=GRIS_MEDIO, rad=-0.2)
caja(ax, 56, 20, 20, 9, "Derivada\n(cambio de área)", "white", BORDE, fs=8.5)
caja(ax, 80, 20, 18, 9, "Cancelada\n(cancelación)", "white", BORDE, fs=8.5)
flecha(ax, 52, 55, 66, 30, color=GRIS_MEDIO, ls=(0, (4, 3)))
ax.text(2, 92, "D4 · Estados de la incidencia observados en producción (8 estados en catálogo)", fontsize=9, color=GRIS_OSCURO, ha="left", fontweight="bold")
ax.text(50, 6, "Las 5 incidencias existentes al auditar presentaban estado «Resuelta»; SLA individual «Fuera de SLA» en reportes.", fontsize=8, color=GRIS_MEDIO, ha="center")
guardar(fig, "D4_ciclo_incidencia.png")

# ---------- D5: Comparativo de roles por navegación real ----------
fig, ax = lienzo(11, 5.6)
ax.text(2, 94, "D5 · Accesos verificados por rol (navegación real en producción)", fontsize=9, color=GRIS_OSCURO, ha="left", fontweight="bold")
cols = ["Ruta", "SUPER ADMIN", "TÉCNICO"]
rows = [
    ("/admin/* (dashboard, incidencias, catálogos...)", "PERMITIDO (verificado)", "Bloqueado → /acceso-restringido"),
    ("/tecnico (exacto)", "404 (no existe como página)", "404 (no existe como página)"),
    ("/coordinador (exacto)", "404 (no existe como página)", "404 (no existe como página)"),
    ("/mis-incidencias", "PERMITIDO (panel usuario)", "Bloqueado → /acceso-restringido"),
    ("/perfil", "PERMITIDO (datos personales)", "PERMITIDO (datos personales)"),
    ("/notificaciones", "PERMITIDO (10 no leídas)", "Bloqueado → /acceso-restringido"),
    ("/r/<codigo> con sesión", "Formulario QR 3 pasos", "Formulario QR 3 pasos"),
    ("/verificar (guardia MFA)", "404 en producción", "404 en producción"),
]
x0, y0 = 2, 78
w_col = [30, 33, 35]
caja(ax, x0, y0, w_col[0], 6, cols[0], GRIS_OSCURO, GRIS_OSCURO, fs=8.5, tc="white", bold=True)
caja(ax, x0 + w_col[0], y0, w_col[1], 6, cols[1], ROJO, ROJO, fs=8.5, tc="white", bold=True)
caja(ax, x0 + w_col[0] + w_col[1], y0, w_col[2], 6, cols[2], GRIS_MEDIO, GRIS_MEDIO, fs=8.5, tc="white", bold=True)
for i, r in enumerate(rows):
    y = y0 - (i + 1) * 9.5
    fc = GRIS_CLARO if i % 2 == 0 else "white"
    for j in range(3):
        texto = r[j]
        color_txt = GRIS_OSCURO
        if texto.startswith("PERMITIDO"):
            color_txt = OK
        elif "Bloqueado" in texto or "404" in texto:
            color_txt = ROJO
        caja(ax, x0 + sum(w_col[:j]), y, w_col[j], 9.5 - 1.2, texto, fc, BORDE, fs=7.3, tc=color_txt)
guardar(fig, "D5_roles_paneles.png")

print("Diagramas generados en", OUT)
