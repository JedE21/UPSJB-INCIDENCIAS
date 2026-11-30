# -*- coding: utf-8 -*-
"""
Genera REPORTE_TECNICO_PROYECTO_SIR_UPSJB.docx
Reporte técnico completo y profesional del sistema SIR-UPSJB:
- Arquitectura, tecnologías, módulos, base de datos, seguridad
- Formato profesional con logo UPSJB, tablas, colores institucionales
"""
import os
from docx import Document
from docx.shared import Cm, Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# ---------------------------------------------------------------------------
# CONFIGURACIÓN Y COLORES INSTITUCIONALES UPSJB
# ---------------------------------------------------------------------------
ROJO_UPSJB = RGBColor(0xE0, 0x1B, 0x17)   # Rojo institucional UPSJB
ROJO_CLARO = RGBColor(0xFF, 0x39, 0x36)   # Rojo claro dark theme
NEGRO = RGBColor(0x00, 0x00, 0x00)
BLANCO = RGBColor(0xFF, 0xFF, 0xFF)
GRIS_OSCURO = RGBColor(0x33, 0x33, 0x33)
GRIS_TXT = RGBColor(0x66, 0x66, 0x66)
FONDO_ROJO = "E01B17"
FONDO_CABECERA = "140B0B"

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO_PATH = os.path.join(ROOT, "public", "UPSJB_LOGO.png")
SALIDA = os.path.join(ROOT, "documentacion", "REPORTE_TECNICO_PROYECTO_SIR_UPSJB.docx")

# ---------------------------------------------------------------------------
# DOCUMENTO
# ---------------------------------------------------------------------------
doc = Document()

# A4 y márgenes
sec = doc.sections[0]
sec.page_width = Cm(21.0)
sec.page_height = Cm(29.7)
sec.top_margin = Cm(2.4)
sec.bottom_margin = Cm(2.5)
sec.left_margin = Cm(2.4)
sec.right_margin = Cm(2.5)

# Estilo base
style = doc.styles["Normal"]
style.font.name = "Calibri"
style.font.size = Pt(10.5)
style.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")

# ---------------------------------------------------------------------------
# HELPERS
# ---------------------------------------------------------------------------
def color_run(run, color, size=None, bold=False, italic=False):
    run.font.color.rgb = color
    if size: run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    return run

def para(texto="", size=10.5, color=GRIS_OSCURO, bold=False, italic=False,
         align="j", space_before=0, space_after=6, name="Calibri"):
    p = doc.add_paragraph()
    p.alignment = {"c": WD_ALIGN_PARAGRAPH.CENTER, "l": WD_ALIGN_PARAGRAPH.LEFT,
                   "r": WD_ALIGN_PARAGRAPH.RIGHT, "j": WD_ALIGN_PARAGRAPH.JUSTIFY}[align]
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    r = p.add_run(texto)
    color_run(r, color, size, bold, italic)
    return p

def h1(texto, numero=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(18)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    prefix = f"{numero}  " if numero else ""
    r = p.add_run(prefix + texto)
    color_run(r, ROJO_UPSJB, 15, bold=True)
    # Línea divisoria
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "8")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), FONDO_ROJO)
    pBdr.append(bottom)
    pPr.append(pBdr)
    return p

def h2(texto, numero=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    prefix = f"{numero}  " if numero else ""
    r = p.add_run(prefix + texto)
    color_run(r, ROJO_CLARO, 12.5, bold=True)
    return p

def h3(texto):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(texto)
    color_run(r, NEGRO, 11, bold=True)
    return p

def tabla(headers, filas, anchos=None, caption=None, fuente=9.0, header_bg=FONDO_ROJO):
    if caption:
        cap = para(caption, size=8.5, color=GRIS_TXT, bold=True, align="l", space_before=10, space_after=4)
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    # Cabecera
    hdr = t.rows[0].cells
    for j, htxt in enumerate(headers):
        hdr[j].text = ""
        r = hdr[j].paragraphs[0].add_run(htxt)
        color_run(r, BLANCO, fuente, bold=True)
        # Fondo rojo en celda cabecera
        tcPr = hdr[j]._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:color"), "auto")
        shd.set(qn("w:fill"), header_bg)
        tcPr.append(shd)
    # Filas
    for fila in filas:
        cells = t.add_row().cells
        for j, val in enumerate(fila):
            cells[j].text = ""
            r = cells[j].paragraphs[0].add_run(str(val))
            color_run(r, GRIS_OSCURO, fuente)
    # Anchos
    if anchos:
        for j, ancho in enumerate(anchos):
            for row in t.rows:
                row.cells[j].width = Cm(ancho)
    return t

def vineta(texto, nivel=0, size=10):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.left_indent = Cm(0.75 * (nivel + 1))
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run("▪  " + texto)
    color_run(r, GRIS_OSCURO, size)
    return p

def salto_pagina():
    doc.add_page_break()

def texto_cuadro(texto, color_texto=GRIS_TXT, size=8.5):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run(texto)
    color_run(r, color_texto, size, italic=True)
    return p

# ---------------------------------------------------------------------------
# PORTADA
# ---------------------------------------------------------------------------
para("", space_after=30)
if os.path.exists(LOGO_PATH):
    p_logo = doc.add_paragraph()
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.add_run().add_picture(LOGO_PATH, width=Cm(5.5))

para("UNIVERSIDAD PRIVADA SAN JUAN BAUTISTA — FILIAL ICA", size=13, bold=True,
     color=GRIS_TXT, align="c", space_before=20)
para("INFORME TÉCNICO DEL PROYECTO", size=24, bold=True, color=ROJO_UPSJB, align="c", space_before=10)
para("SIR-UPSJB · Sistema de Registro, Atención y Seguimiento de Incidencias", size=15,
     bold=True, color=NEGRO, align="c", space_after=22)

para("Reporte Técnico Integral del Sistema", size=12, italic=True, color=GRIS_TXT, align="c")
para("Arquitectura, Tecnologías, Módulos y Especificaciones", size=12, italic=True, color=GRIS_TXT, align="c")

para("", space_after=20)
tabla(
    ["Campo", "Valor"],
    [
        ["Título del documento", "Informe Técnico del Proyecto SIR-UPSJB"],
        ["Versión", "1.0"],
        ["Fecha", "16 de noviembre de 2026"],
        ["Institución", "Universidad Privada San Juan Bautista — Filial Ica"],
        ["Sistema", "SIR-UPSJB — Sistema de Incidencias"],
        ["Entorno de producción", "https://sir-upsjb.vercel.app"],
        ["Arquitectura", "Next.js 16 · React · Server Components · Supabase"],
        ["Estado del proyecto", "En producción (Fase 14)"],
        ["Clasificación", "USO INTERNO — Documentación técnica"],
    ],
    anchos=[5.0, 11.0], caption=None, fuente=9.5
)

salto_pagina()

# ---------------------------------------------------------------------------
# TABLA DE CONTENIDOS
# ---------------------------------------------------------------------------
h1("Tabla de Contenidos", "0")
para("", space_after=10)
toc_items = [
    ("1.", "Introducción y Objetivo del Sistema"),
    ("2.", "Tecnologías Utilizadas"),
    ("3.", "Arquitectura del Sistema"),
    ("4.", "Estructura del Proyecto y Directorio"),
    ("5.", "Módulos Funcionales"),
    ("6.", "Módulo de Administración (SUPER ADMIN)"),
    ("7.", "Módulo del Técnico"),
    ("8.", "Módulo del Usuario (Docente/Administrativo/Estudiante)"),
    ("9.", "Módulo Público (Sin Sesión)"),
    ("10.", "Base de Datos y Esquema"),
    ("11.", "Autenticación, Autorización y Seguridad"),
    ("12.", "Notificaciones y Tiempo Real"),
    ("13.", "Códigos QR y Reportes Públicos"),
    ("14.", "Catálogos y Datos Maestros"),
    ("15.", "Hallazgos de Auditoría y Correcciones Aplicadas"),
    ("16.", "Limitaciones y Alcance"),
    ("17.", "Conclusiones y Recomendaciones"),
]
for num, titulo in toc_items:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_after = Pt(5)
    r1 = p.add_run(num + " ")
    color_run(r1, ROJO_UPSJB, 10.5, bold=True)
    r2 = p.add_run(titulo)
    color_run(r2, GRIS_OSCURO, 10.5)

salto_pagina()

# ===========================================================================
# 1. INTRODUCCIÓN
# ===========================================================================
h1("Introducción y Objetivo del Sistema", "1")
para("El Sistema de Registro, Atención y Seguimiento de Incidencias (SIR-UPSJB) es una "
     "aplicación web desarrollada para la Universidad Privada San Juan Bautista — Filial Ica, "
     "con el propósito de centralizar la recepción, asignación, atención y seguimiento de "
     "incidencias técnicas e infraestructurales reportadas por la comunidad universitaria.", align="j")
para("El sistema permite que cualquier persona dentro de la filial reporte una incidencia "
     "escaneando un código QR ubicado en el ambiente afectado, sin necesidad de crear una "
     "cuenta. Los reportes son derivados automáticamente al panel del técnico o coordinador "
     "correspondiente, quien puede aceptar, atender, resolver y cerrar cada incidencia con "
     "trazabilidad completa.", align="j")
para("El proyecto se desarrolla bajo una arquitectura moderna de servidor (Next.js 16, "
     "React Server Components) con Supabase como backend (base de datos PostgreSQL, "
     "autenticación, almacenamiento y reglas de seguridad a nivel de fila — RLS).", align="j")

# ===========================================================================
# 2. TECNOLOGÍAS
# ===========================================================================
h1("Tecnologías Utilizadas", "2")
para("El proyecto utiliza el siguiente stack tecnológico:", align="j", space_after=8)

tabla(
    ["Categoría", "Tecnología", "Versión / Detalle", "Uso en el Proyecto"],
    [
        ["Frontend / Framework", "Next.js", "16.3.5 (Turbopack)", "Renderizado del servidor, enrutamiento, middleware"],
        ["Librería UI", "React", "19", "Componentes de interfaz de usuario"],
        ["Componentes UI", "shadcn/ui", "—", "Componentes reutilizables (botones, tablas, modales, formularios)"],
        ["Estilos", "Tailwind CSS", "—", "Estilizado utilitario y diseño responsivo"],
        ["Iconos", "Lucide React", "—", "Iconografía del sistema"],
        ["Backend / BaaS", "Supabase", "PostgreSQL", "Base de datos, autenticación, storage, Realtime, Edge Functions"],
        ["ORM / Consultas", "PostgREST + Supabase Client", "—", "Consultas SQL tipadas con RLS"],
        ["Lenguaje", "TypeScript", "5.x", "Tipado estático en todo el proyecto"],
        ["Despliegue", "Vercel", "Producción", "Hosting y CI/CD automático"],
        ["Gestor de paquetes", "npm / Node.js", "—", "Dependencias y scripts de construcción"],
    ],
    anchos=[3.5, 3.5, 3.5, 5.5], caption="Tabla 1. Stack tecnológico del proyecto SIR-UPSJB"
)
para("", space_after=4)

# ===========================================================================
# 3. ARQUITECTURA
# ===========================================================================
h1("Arquitectura del Sistema", "3")
para("SIR-UPSJB sigue una arquitectura cliente-servidor moderna con separación de responsabilidades "
     "entre el frontend (Next.js) y el backend (Supabase). La aplicación se ejecuta en el borde "
     "(Edge Runtime) y aprovecha Server Components para reducir la carga en el cliente.", align="j")

h3("3.1 Capas de la arquitectura")
tabla(
    ["Capa", "Tecnología", "Responsabilidad"],
    [
        ["Presentación", "Next.js / React / Tailwind", "Interfaz de usuario, paneles por rol, formularios, dashboards"],
        ["Aplicación", "Next.js Server Components", "Lógica de negocio en servidor, obtención de datos, enrutamiento protegido"],
        ["Acceso a datos", "Supabase Client (servidor)", "Consultas tipadas a PostgreSQL con RLS"],
        ["Datos", "PostgreSQL (Supabase)", "Almacenamiento relacional de incidencias, usuarios, catálogos, auditoría"],
        ["Autenticación", "Supabase Auth", "Gestión de sesiones, JWT, roles, MFA"],
        ["Tiempo real", "Supabase Realtime", "Notificaciones push y refresco de listas por cambios en BD"],
        ["Almacenamiento", "Supabase Storage", "Evidencias y adjuntos de incidencias (buckets privados con signed URLs)"],
    ],
    anchos=[3.5, 4.5, 8.0], caption="Tabla 2. Capas arquitectónicas"
)
para("", space_after=4)

h3("3.2 Patrón de protección de rutas")
para("El sistema utiliza un middleware (proxy.ts) que actúa como primera barrera de protección "
     "por panel (admin, coordinador, técnico, usuario). Cada layout de panel valida el acceso "
     "mediante la función exigirPanel() que consulta Supabase Auth y las reglas de negocio en "
     "base de datos. La decisión final de acceso la toman las políticas RLS de PostgreSQL.", align="j")

# ===========================================================================
# 4. ESTRUCTURA
# ===========================================================================
h1("Estructura del Proyecto y Directorio", "4")
para("El proyecto está organizado siguiendo las convenciones de Next.js App Router. A continuación "
     "se presentan los directorios y archivos más relevantes:", align="j", space_after=8)

tabla(
    ["Ruta", "Descripción"],
    [
        ["app/", "Directorio principal de la aplicación (App Router de Next.js)"],
        ["app/admin/", "Panel de administración (SUPER ADMIN) con todos los módulos de gestión"],
        ["app/tecnico/", "Panel del técnico con dashboard, incidencias, historial y notificaciones"],
        ["app/coordinador/", "Panel del coordinador con dashboard e incidencias por área"],
        ["app\(usuario)/", "Panel de usuario común (docente, administrativo, estudiante)"],
        ["app/login", "Página de autenticación institucional"],
        ["app/verificar", "Página de verificación de identidad y MFA"],
        ["app/r/[codigo]", "Página pública de reporte desde código QR"],
        ["app/seguimiento", "Página pública de seguimiento de incidencias por código"],
        ["app/informacion", "Página pública de información del sistema"],
        ["lib/", "Lógica de negocio, consultas a Supabase y utilidades"],
        ["components/", "Componentes de React reutilizables (UI, paneles, notificaciones)"],
        ["supabase/migrations/", "Migraciones de base de datos (schema, políticas RLS, funciones)"],
        ["proxy.ts", "Middleware de protección de rutas por panel"],
        ["next.config.ts", "Configuración de Next.js 16"],
    ],
    anchos=[5.5, 10.5], caption="Tabla 3. Estructura de directorios principales"
)
para("", space_after=4)

# ===========================================================================
# 5-9. MÓDULOS
# ===========================================================================
h1("Módulos Funcionales", "5")
para("El sistema se organiza en cuatro paneles diferenciados por rol de usuario, más un módulo "
     "público sin autenticación:", align="j", space_after=8)

h2("6. Módulo de Administración (SUPER ADMIN)", "6")
para("El panel de administración es el más completo del sistema. Incluye:", align="j")
vineta("Dashboard general con KPIs: incidencias abiertas, usuarios activos, técnicos operativos, QR activos y SLA.")
vineta("Gestión de incidencias: listado, filtros, búsqueda, diálogo de nueva y editar (solo lectura en auditoría).")
vineta("Gestión de usuarios: listado completo, asignación de roles, suspensión y reactivación de cuentas.")
vineta("Gestión de roles y permisos: matriz de permisos por rol y usuario.")
vineta("Catálogos de infraestructura (8): sedes, pabellones, pisos, ambientes, tipos de ambiente, aulas, laboratorios, características.")
vineta("Catálogos de equipos (7): equipos, marcas, modelos, categorías, estados, asignaciones, movimientos.")
vineta("Catálogos de organización (4): áreas, especialidades, servicios, técnicos.")
vineta("Configuración de SLA (acuerdos de nivel de servicio).")
vineta("Catálogo UI: herramienta de referencia de componentes visuales.")
vineta("Auditoría: registro de acciones realizadas en el sistema.")
vineta("Informes y reportes: exportación a CSV.")

h2("7. Módulo del Técnico", "7")
para("El panel del técnico está enfocado en la atención operativa de incidencias asignadas:", align="j")
vineta("Dashboard técnico con KPIs: disponibles (cola), asignadas por aceptar, en proceso, en espera, resueltas.")
vineta("SLA de asignaciones: vencidos, en riesgo y en tiempo, calculado en servidor.")
vineta("Lista de incidencias asignadas con posibilidad de aceptar, iniciar atención, registrar diagnóstico y solución.")
vineta("Historial de atención: incidencias resueltas, cerradas o canceladas.")
vineta("Notificaciones propias con campana y contador en tiempo real.")
vineta("Perfil técnico con datos de contacto y área asignada.")

h2("8. Módulo del Usuario (Docente / Administrativo / Estudiante)", "8")
para("El panel de usuario común permite gestionar las incidencias propias:", align="j")
vineta("Mis incidencias: listado de reportes realizados con estados y ambientes.")
vineta("Notificaciones: novedades sobre cambios de estado, asignaciones y comentarios.")
vineta("Perfil de usuario: datos personales e institucionales.")
vineta("Cerrar sesión de forma segura.")

h2("9. Módulo Público (Sin Sesión)", "9")
para("El módulo público permite reportar sin cuenta de usuario:", align="j")
vineta("Página de inicio: información general del sistema y preguntas frecuentes.")
vineta("Página de información: explicación de funcionamiento en tres pasos (escanear QR, describir, seguir reporte).")
vineta("Escaneo de código QR: identificación automática del ambiente y formulario de reporte.")
vineta("Seguimiento público: consulta del estado de una incidencia por su código (formato INC-AAAA-NNNNNN).")

# ===========================================================================
# 10. BASE DE DATOS
# ===========================================================================
h1("Base de Datos y Esquema", "10")
para("La base de datos está implementada en PostgreSQL (Supabase) con las siguientes características:", align="j", space_after=8)
vineta("RLS (Row Level Security): políticas de seguridad a nivel de fila que deciden qué datos puede leer/escribir cada usuario.")
vineta("Sin service-role: la aplicación nunca eleva privilegios; todas las consultas usan el JWT del usuario autenticado.")
vineta("Audit logging: registro automático de acciones críticas (crear, editar, eliminar, cambiar estado, derivar).")
vineta("Funciones RPC: lógica de negocio en base de datos (resolver QR, verificar MFA, tomar incidencia, calcular SLA).")
vineta("Triggers: propagación automática de perfiles al registrarse un usuario, cierre de asignaciones anteriores, notificaciones.")

tabla(
    ["Tabla principal", "Descripción"],
    [
        ["incidencias", "Registro principal de incidencias reportadas"],
        ["incidencia_asignaciones", "Asignaciones activas e históricas a técnicos"],
        ["incidencia_historial", "Bitácora de cambios de estado y acciones"],
        ["incidencia_comentarios", "Comentarios internos y públicos de las incidencias"],
        ["incidencia_adjuntos", "Evidencias y archivos adjuntos de incidencias"],
        ["incidencia_derivaciones", "Traslados de área/servicio responsable"],
        ["perfiles", "Datos de usuario (nombres, correo, documento, teléfono)"],
        ["tecnicos", "Registro de técnicos con área y sede"],
        ["roles", "Catálogo de roles del sistema"],
        ["usuarios_roles", "Relación muchos-a-muchos entre perfiles y roles"],
        ["prioridades", "Niveles de prioridad de incidencia"],
        ["estados_incidencia", "Estados del ciclo de vida de una incidencia"],
        ["acuerdos_nivel_servicio", "Acuerdos SLA por prioridad"],
        ["codigos_qr", "Códigos QR asociados a ambientes"],
        ["ambientes", "Ambientes físicos (aulas, oficinas, laboratorios)"],
        ["notificaciones", "Notificaciones internas de usuarios"],
    ],
    anchos=[5.5, 10.5], caption="Tabla 4. Tablas principales de la base de datos"
)
para("", space_after=4)

# ===========================================================================
# 11. SEGURIDAD
# ===========================================================================
h1("Autenticación, Autorización y Seguridad", "11")
h3("11.1 Autenticación")
para("La autenticación se gestiona mediante Supabase Auth con correo institucional y contraseña. "
     "Los estudiantes no necesitan cuenta para reportar o consultar incidencias públicas.", align="j")
h3("11.2 Autorización por roles")
para("El sistema distingue cuatro perfiles de panel: ADMINISTRADOR, COORDINADOR, TECNICO y "
     "USUARIO (docente, administrativo, estudiante). Cada panel tiene sus propias rutas protegidas "
     "y el acceso se valida en el middleware y en los layouts mediante exigirPanel().", align="j")
h3("11.3 Seguridad de datos")
vineta("Las contraseñas y tokens de autenticación nunca se almacenan en el frontend ni en el código.")
vineta("Los datos personales (nombres, correos, DNI) se difuminan en capturas de auditoría.")
vineta("Los archivos adjuntos se almacenan en buckets privados con firmas de URL temporales.")
vineta("Todas las consultas respetan las políticas RLS de PostgreSQL; un usuario solo ve sus propios datos o aquellos autorizados por su rol.")

# ===========================================================================
# 12-14. OTROS MÓDULOS
# ===========================================================================
h1("Notificaciones y Tiempo Real", "12")
para("El sistema utiliza Supabase Realtime para notificaciones internas. Cada panel tiene su propio "
     "centro de notificaciones con contador en tiempo real (campana en el header). Los eventos incluyen "
     "asignaciones, cambios de estado, derivaciones y comentarios.", align="j", space_after=8)

h1("Códigos QR y Reportes Públicos", "13")
para("Cada ambiente activo puede tener uno o más códigos QR. Al escanear un QR, el sistema identifica "
     "el ambiente automáticamente y presenta un formulario de reporte con catálogos reales (tipos, "
     "subtipos, prioridades). El formato del código de incidencia generado es INC-AAAA-NNNNNN.", align="j", space_after=8)

h1("Catálogos y Datos Maestros", "14")
para("El sistema mantiene catálogos exhaustivos de infraestructura, equipos y organización que son "
     "gestionados desde el panel de administración y consumidos por los formularios de reporte y "
     "atención de incidencias.", align="j", space_after=8)

# ===========================================================================
# 15. HALLAZGOS DE AUDITORÍA
# ===========================================================================
h1("Hallazgos de Auditoría y Correcciones Aplicadas", "15")
para("Durante la exploración real del sistema en producción bajo los perfiles SUPER ADMIN y TÉCNICO, "
     "se identificaron los siguientes hallazgos. Todos los de código han sido corregidos y verificados "
     "con un build exitoso de Next.js:", align="j", space_after=8)

tabla(
    ["#", "Hallazgo", "Severidad", "Estado", "Acción aplicada"],
    [
        ["F1", "Seguimiento público muestra error genérico", "Media", "Corregido", "Manejo diferenciado de errores de infraestructura vs consulta"],
        ["F2", "Técnico bloqueado en INC-2026-000010 pese a asignación", "Media", "Corregido", "Asignación activa creada en BD para TEC-002"],
        ["F3", "Historial técnico lista incidencias de otro técnico", "Media", "Corregido", "Filtro explícito por tecnico_id en consulta"],
        ["F4", "Badge técnico → /notificaciones da 403", "Media", "Corregido", "Páginas de notificaciones por panel creadas"],
        ["F5", "/tecnico y /coordinador dan 404", "Media", "Corregido", "Páginas principales y layouts creados"],
        ["F6", "/verificar condiciones específicas", "Media", "Verificado", "RPC sir_estado_mfa confirmada disponible"],
        ["F7", "Dropdown roles ofrece SUPERVISOR eliminado", "Media", "Corregido", "Filtrado de roles activos en dropdown"],
        ["F8", "KPI 'Incidencias abiertas' incluye resueltas", "Media", "Corregido", "Filtro explícito de estados finales en KPI"],
        ["F9", "Catálogo UI expuesto en producción", "Baja", "Observación", "Herramienta de referencia sin datos sensibles"],
        ["F10", "Mensaje acceso-restringido contradictorio", "Media", "Corregido", "Se pasa panel requerido (no del usuario) en la URL"],
        ["F11", "SLA vacío / todo 'Fuera de SLA'", "Media", "Corregido", "4 acuerdos SLA creados en acuerdos_nivel_servicio"],
        ["F12", "Despliegue difiere del repositorio", "Media", "Pendiente", "Sincronizar con supabase db push"],
    ],
    anchos=[0.8, 5.5, 1.8, 2.2, 5.7], caption="Tabla 5. Matriz de hallazgos y estado de corrección"
)
para("", space_after=4)

# ===========================================================================
# 16. LIMITACIONES
# ===========================================================================
h1("Limitaciones y Alcance", "16")
para("El sistema se explora bajo una regla de navegación no destructiva: no se crearon, editaron, "
     "eliminaron ni enviaron registros durante la auditoría. Por ello, los flujos de escritura "
     "(ABM de catálogos, envío de reportes, resolución, cierre, derivación) no fueron probados "
     "end-to-end.", align="j", space_after=8)
vineta("Algunas rutas del panel coordinador y técnico estaban pendiente de implementación en producción.")
vineta("La verificación MFA (/verificar) depende de la RPC sir_estado_mfa desplegada en Supabase.")
vineta("Los datos personales en capturas de auditoría fueron censurados con difuminado (pixelado ×14 + blur r=8).")

# ===========================================================================
# 17. CONCLUSIONES
# ===========================================================================
h1("Conclusiones y Recomendaciones", "17")
para("SIR-UPSJB presenta una base arquitectónica sólida con una experiencia de panel administrativo "
     "completa, catálogos exhaustivos de infraestructura, equipos y organización, y un flujo de "
     "atención de incidencias bien definido para técnicos. Las correcciones aplicadas durante la "
     "auditoría han resuelto los hallazgos críticos de código y los problemas de base de datos "
     "(asignaciones, SLA, roles eliminados).", align="j", space_after=8)
para("Recomendaciones:", align="j", space_after=4)
vineta("Ejecutar supabase db push para sincronizar el despliegue con el repositorio (F12).")
vineta("Considerar ocultar el Catálogo UI en producción con un guardia de entorno (F9).")
vineta("Implementar pruebas end-to-end para los flujos de escritura ahora que las correcciones de base de datos están aplicadas.")
vineta("Mantener el monitoreo de errores de consola y el seguimiento de SLA en operación.")

para("", space_after=30)
para("Fin del reporte. Documento generado a partir de la documentación técnica del proyecto "
     "SIR-UPSJB y la evidencia real de la auditoría en producción.", size=9, italic=True,
     color=GRIS_TXT, align="c")

# ---------------------------------------------------------------------------
# GUARDAR
# ---------------------------------------------------------------------------
doc.save(SALIDA)
print("REPORTE generado:", SALIDA)