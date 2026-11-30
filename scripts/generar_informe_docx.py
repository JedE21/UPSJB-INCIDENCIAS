# -*- coding: utf-8 -*-
"""Genera INFORME_TECNICO_INTEGRAL_SIR_UPSJB.docx (A4, 30 secciones) con:
portada institucional UPSJB, TOC actualizable, encabezados/pies con numeracion,
capturas reales incrustadas (versiones censuradas), diagramas D1-D5,
matrices de hallazgos y de pruebas, limitaciones y anexos.
No incluye credenciales ni datos personales sin censurar."""
import os
from PIL import Image
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(BASE, ".."))
EV = os.path.join(ROOT, "documentacion", "evidencias")
DG = os.path.join(EV, "diagramas")
LOGO = os.path.join(ROOT, "public", "UPSJB_LOGO.png")
SALIDA = os.path.join(ROOT, "documentacion", "INFORME_TECNICO_INTEGRAL_SIR_UPSJB.docx")

ROJO = RGBColor(0xE0, 0x1B, 0x17)
GRIS_TXT = RGBColor(0x40, 0x40, 0x40)
GRIS_CLARO = RGBColor(0x77, 0x70, 0x70)
NEGRO = RGBColor(0x1C, 0x10, 0x10)
VERDE = RGBColor(0x1F, 0x7A, 0x33)
NARANJA = RGBColor(0xB2, 0x6A, 0x00)
FONDO_ROJO = "E01B17"
FONDO_GRIS = "F3ECEC"

FECHA = "16 de noviembre de 2026"
VERSION = "1.0"
COD_DOC = "INF-SIR-UPSJB-2026-01"

doc = Document()
fig_n = 0
tab_n = 0
FIGS = {}

# ------------------------------------------------------------------ estilos
st = doc.styles["Normal"]
st.font.name = "Calibri"
st.font.size = Pt(10.5)
st.font.color.rgb = NEGRO
st.paragraph_format.space_after = Pt(6)
st.paragraph_format.line_spacing = 1.15

for lvl, size, color in [("Heading 1", 16, ROJO), ("Heading 2", 13, NEGRO), ("Heading 3", 11.5, GRIS_TXT)]:
    s = doc.styles[lvl]
    s.font.name = "Calibri"
    s.font.size = Pt(size)
    s.font.bold = True
    s.font.color.rgb = color
    s.paragraph_format.space_before = Pt(14 if lvl == "Heading 1" else 10)
    s.paragraph_format.space_after = Pt(6)
    s.paragraph_format.keep_with_next = True

sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
sec.top_margin = sec.bottom_margin = Cm(2.4)
sec.left_margin = sec.right_margin = Cm(2.5)
sec.different_first_page_header_footer = True

uf = OxmlElement("w:updateFields"); uf.set(qn("w:val"), "true")
doc.settings.element.append(uf)


def para(texto="", size=10.5, bold=False, italic=False, color=NEGRO, align=None,
         space_after=6, space_before=0):
    p = doc.add_paragraph()
    r = p.add_run(texto)
    r.font.size = Pt(size); r.font.bold = bold; r.font.italic = italic
    r.font.color.rgb = color
    if align == "c": p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "j": p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    elif align == "r": p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(space_before)
    return p


def vineta(texto, bold_prefix=None):
    p = doc.add_paragraph(style="List Bullet")
    if bold_prefix:
        r = p.add_run(bold_prefix); r.font.bold = True; r.font.color.rgb = NEGRO
    r = p.add_run(texto); r.font.color.rgb = NEGRO
    p.paragraph_format.space_after = Pt(3)
    return p


def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), hexcolor)
    tcPr.append(shd)


def celda(cell, texto, bold=False, size=9.5, color=NEGRO, align=None, bg=None, italic=False):
    cell.text = ""
    p = cell.paragraphs[0]
    lineas = str(texto).split("\n")
    for i, ln in enumerate(lineas):
        r = p.add_run(ln)
        r.font.size = Pt(size); r.font.bold = bold; r.font.italic = italic
        r.font.color.rgb = color
        r.font.name = "Calibri"
        if i < len(lineas) - 1:
            r.add_break()
    if align == "c": p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "r": p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if bg: shade(cell, bg)


def tabla(headers, filas, anchos=None, header_bg=FONDO_ROJO, fuente=9.0,
          color_fn=None, caption=None, align_col0=None):
    global tab_n
    tab_n += 1
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    hdr = t.rows[0].cells
    for j, htxt in enumerate(headers):
        celda(hdr[j], htxt, bold=True, size=fuente, color=RGBColor(0xFF, 0xFF, 0xFF),
              align="c", bg=header_bg)
    for fila in filas:
        cells = t.add_row().cells
        for j, val in enumerate(fila):
            color = NEGRO
            if color_fn: color = color_fn(j, val)
            celda(cells[j], val, size=fuente, color=color,
                  align=("c" if (align_col0 and j in align_col0) else None))
    if anchos:
        for j, w in enumerate(anchos):
            for row in t.rows:
                row.cells[j].width = Cm(w)
    if caption:
        para(f"Tabla {tab_n}. {caption}", size=8.5, italic=True, color=GRIS_TXT, align="c",
             space_before=4, space_after=2)
    para("Fuente: elaboración propia a partir de la exploración en producción (16/11/2026).",
         size=7.5, italic=True, color=GRIS_CLARO, align="c", space_after=8)
    return t


def img_fit(ruta, max_w=16.0, max_h=19.5):
    with Image.open(ruta) as im:
        w, h = im.size
    ratio = w / h
    if ratio >= max_w / max_h:
        return Cm(max_w), Cm(max_w / ratio)
    return Cm(max_h * ratio), Cm(max_h)


def figura(nombre, pie, clave=None, carpeta=EV, max_w=16.0, max_h=19.5):
    global fig_n
    ruta = os.path.join(carpeta, nombre)
    if not os.path.exists(ruta):
        para(f"[EVIDENCIA NO DISPONIBLE: {nombre}]", size=9, italic=True, color=ROJO, align="c")
        return
    fig_n += 1
    FIGS[clave or nombre] = fig_n
    w, h = img_fit(ruta, max_w, max_h)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(8); p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(ruta, width=w, height=h)
    para(f"Figura {fig_n}. {pie}", size=8.5, italic=True, color=GRIS_TXT, align="c", space_after=10)
    return fig_n


def fg(clave):
    return f"Fig. {FIGS[clave]}"


def frango(c1, c2):
    return f"Fig. {FIGS[c1]}–{FIGS[c2]}"


def salto():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def fuente_campo(p, instr, texto):
    run = p.add_run()
    fld1 = OxmlElement("w:fldChar"); fld1.set(qn("w:fldCharType"), "begin")
    instrText = OxmlElement("w:instrText"); instrText.set(qn("xml:space"), "preserve")
    instrText.text = instr
    fld2 = OxmlElement("w:fldChar"); fld2.set(qn("w:fldCharType"), "separate")
    t = OxmlElement("w:t"); t.text = texto
    fld3 = OxmlElement("w:fldChar"); fld3.set(qn("w:fldCharType"), "end")
    for el in (fld1, instrText, fld2, t, fld3):
        run._r.append(el)
    return run


# ------------------------------------------------------------------ header/footer
hd = sec.header.paragraphs[0]
hd.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = hd.add_run("Informe Técnico Integral · SIR-UPSJB · " + COD_DOC)
r.font.size = Pt(7.5); r.font.color.rgb = GRIS_CLARO; r.font.italic = True

ft = sec.footer
fp = ft.paragraphs[0]
r = fp.add_run(); r.add_picture(LOGO, height=Cm(0.9))
r2 = fp.add_run("   Universidad Privada San Juan Bautista — Filial Ica · SIR-UPSJB · Sistema de Incidencias")
r2.font.size = Pt(7.5); r2.font.color.rgb = GRIS_CLARO
fp2 = ft.add_paragraph(); fp2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
rr = fp2.add_run("Página "); rr.font.size = Pt(7.5); rr.font.color.rgb = GRIS_CLARO
run_p = fuente_campo(fp2, "PAGE", "1"); run_p.font.size = Pt(7.5); run_p.font.color.rgb = GRIS_CLARO
rr = fp2.add_run(" de "); rr.font.size = Pt(7.5); rr.font.color.rgb = GRIS_CLARO
run_np = fuente_campo(fp2, "NUMPAGES", "1"); run_np.font.size = Pt(7.5); run_np.font.color.rgb = GRIS_CLARO

# ------------------------------------------------------------------ PORTADA
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(30)
p.add_run().add_picture(LOGO, width=Cm(6.0))
para("UNIVERSIDAD PRIVADA SAN JUAN BAUTISTA — FILIAL ICA", size=12, bold=True,
     color=GRIS_TXT, align="c", space_before=16)
para("INFORME TÉCNICO INTEGRAL", size=26, bold=True, color=NEGRO, align="c", space_before=10)
para("SIR-UPSJB · Sistema de Registro, Atención y Seguimiento de Incidencias", size=15,
     bold=True, color=ROJO, align="c")
para("Auditoría funcional con exploración real en producción (https://sir-upsjb.vercel.app) "
     "bajo los perfiles SUPER ADMIN y TÉCNICO", size=11.5, italic=True, color=GRIS_TXT,
     align="c", space_after=22)

tabla(
    ["Campo", "Valor"],
    [
        ["Título del documento", "Informe Técnico Integral — Sistema SIR-UPSJB"],
        ["Código", COD_DOC],
        ["Versión", VERSION],
        ["Fecha de la auditoría", FECHA],
        ["Elaborado por", "Equipo de auditoría LRPD DBA (harness OpenCode + Playwright)"],
        ["Destinatario", "Equipo de desarrollo y dirección del proyecto SIR-UPSJB"],
        ["Clasificación", "USO INTERNO — contiene capturas con datos personales censurados"],
        ["Herramienta de exploración", "Playwright MCP (Chromium) · navegación no destructiva"],
        ["Complementos de evidencia", "Consultas de solo lectura a la base Supabase del proyecto"],
    ],
    anchos=[5.0, 11.0], caption="Identificación del documento", fuente=9.5,
)
para("AVISO DE CONFIDENCIALIDAD: este documento no incluye contraseñas, tokens ni datos de "
     "autenticación. En las capturas se difuminaron nombres, correos y documentos de identidad "
     "de terceros; las capturas de perfil completo se excluyeron y se describen por texto.",
     size=8.5, italic=True, color=ROJO, align="c", space_before=10)
salto()

# ------------------------------------------------------------------ TOC
para("Tabla de contenido", size=16, bold=True, color=ROJO, space_after=4)
pto = doc.add_paragraph()
fuente_campo(pto, 'TOC \\o "1-2" \\h \\z \\u',
             "Haga clic derecho aquí y seleccione «Actualizar campos» para generar el índice.")
para("El índice se genera automáticamente al actualizar los campos (F9 en Microsoft Word).",
     size=8, italic=True, color=GRIS_CLARO)
salto()

def h1(num, texto):
    return doc.add_heading(f"{num}. {texto}", level=1)

def h2(texto):
    return doc.add_heading(texto, level=2)

# ================================================================== 1 CONTROL
h1(1, "Control del documento")
para("Este informe consolida la auditoría integral del sistema SIR-UPSJB desplegado en producción. "
     "Toda la evidencia fue recolectada mediante navegación real con Playwright (Chromium) el "
     "16/11/2026, respetando una regla operativa de no destructividad: no se crearon, editaron, "
     "eliminaron, aprobaron ni enviaron registros desde la interfaz. Las consultas complementarias "
     "a la base de datos fueron de solo lectura.", align="j")
tabla(
    ["Versión", "Fecha", "Autor", "Resumen del cambio"],
    [[VERSION, FECHA, "Equipo de auditoría LRPD DBA",
      "Emisión inicial: auditoría completa SUPER ADMIN + TÉCNICO con capturas incrustadas, 5 diagramas, 12 hallazgos y 36 pruebas."]],
    anchos=[2.0, 3.2, 4.8, 6.0], caption="Historial de versiones", fuente=9,
)

# ================================================================== 2 RESUMEN
h1(2, "Resumen ejecutivo")
para("SIR-UPSJB es un sistema web para registrar, atender y dar seguimiento a incidencias del "
     "campus Filial Ica de la Universidad Privada San Juan Bautista, con entrada pública vía QR "
     "colocados en ambientes y paneles diferenciados por rol. La auditoría verificó de punta a "
     "punta la experiencia pública, la autenticación, el panel del SUPER ADMINISTRADOR (15 accesos "
     "de menú), el panel del TÉCNICO, el aislamiento de roles, la vista móvil y los flujos de "
     "reporte por QR.", align="j")
para("En términos generales, la aplicación se comporta de manera sólida y coherente: los paneles "
     "renderizan, la navegación de catálogos es completa (8 catálogos de infraestructura, 7 de "
     "equipos, 4 de organización), la auditoría append-only funciona con filtros y el sistema "
     "bloquea correctamente los accesos cruzados entre paneles. No obstante, se identificaron 12 "
     "hallazgos, de los cuales dos son de severidad alta y afectan directamente la operación "
     "esperada del sistema: el seguimiento público no muestra el estado de un reporte con códigos "
     "válidos (F1) y un técnico no puede abrir una incidencia que la base de datos registra como "
     "asignada y activa a su nombre (F2).", align="j")
tabla(
    ["Indicador de la auditoría", "Valor"],
    [
        ["Perfiles auditados", "2 (SUPER ADMIN — ADMINISTRADOR; TÉCNICO — TEC-002)"],
        ["Módulos/paneles explorados", "24 rutas con captura (públicas, admin, técnico, móviles)"],
        ["Pruebas documentadas", "36 (28 exitosas, 4 fallidas, 1 no aplicable, 3 no verificadas)"],
        ["Hallazgos", "12 (2 alta, 6 media, 4 baja)"],
        ["Evidencia gráfica", "Capturas incrustadas + 5 diagramas + índice de anexos"],
    ],
    anchos=[7.0, 9.0], caption="Cifras clave del informe", fuente=9.5,
)

# ================================================================== 3 OBJETIVOS
h1(3, "Objetivos y alcance")
h2("3.1 Objetivo general")
para("Auditar de manera integral el sistema SIR-UPSJB en su despliegue de producción, "
     "documentando con evidencia verificable el comportamiento de la experiencia pública, la "
     "autenticación, los paneles por rol, los catálogos, los flujos de incidencias y la seguridad "
     "de rutas, generando un informe único con capturas reales incrustadas.", align="j")
h2("3.2 Objetivos específicos")
for t in [
    "Verificar el funcionamiento de las rutas públicas: inicio, reportar, consultar (seguimiento), información y reporte vía QR (/r/<código>).",
    "Explorar el panel del SUPER ADMINISTRADOR módulo por módulo, sin ejecutar operaciones de escritura.",
    "Explorar el panel del TÉCNICO: dashboard, cola de incidencias, detalle, historial y perfil.",
    "Verificar el aislamiento de roles intentando (con sesión legítima) acceder a paneles ajenos.",
    "Documentar el comportamiento responsive en viewport móvil (390×844).",
    "Registrar hallazgos con severidad y una matriz de pruebas con estados explícitos.",
]:
    vineta(t)
h2("3.3 Alcance y límites operativos")
para("Alcance: aplicación desplegada en https://sir-upsjb.vercel.app el 16/11/2026, navegación de "
     "superficie (UI) y verificaciones de solo lectura en base de datos. Fuera de alcance: pruebas "
     "de escritura real, pruebas de carga, análisis de red, pentesting intrusivo y pruebas con "
     "otros navegadores (se usó Chromium).", align="j")

# ================================================================== 4 METODOLOGIA
h1(4, "Metodología y criterios de verificación")
para("La auditoría combinó tres técnicas complementarias:", align="j")
vineta("Exploración controlada con Playwright MCP (Chromium): navegación real, capturas de pantalla y lectura del DOM visible. Se permitió iniciar/cerrar sesión, pero ninguna operación de creación, edición, eliminación, aprobación o envío.")
vineta("Verificación de datos de solo lectura: consultas directas a tablas del proyecto (roles de las cuentas, asignaciones de incidencias, códigos QR activos) para contrastar lo que la UI muestra con lo que la base registra.")
vineta("Revisión de la documentación y el código declarado del proyecto (proxy.ts, docs/ y migraciones) para explicar el comportamiento observado; esto se etiqueta como inferencia técnica y no como verificación en ejecución.")
h2("4.1 Criterios de clasificación")
tabla(
    ["Etiqueta", "Significado"],
    [
        ["VERIFICADO", "Observado directamente en producción mediante captura o consulta de datos, reproducible."],
        ["OBSERVACIÓN", "Comportamiento detectado una vez, no reproducido sistemáticamente, o leído en la interfaz sin prueba activa."],
        ["INFERENCIA", "Conclusión técnica derivada del código/documentación del proyecto; no ejecutada en producción durante la auditoría."],
    ],
    anchos=[3.5, 12.5], caption="Criterios de evidencia usados en todo el informe", fuente=9.5,
)
h2("4.2 Reglas de manejo de datos")
vineta("No se registraron contraseñas, tokens ni datos de autenticación en el informe ni en las capturas.")
vineta("Nombres, correos y documentos de identidad visibles en capturas se difuminaron (píxelado + desenfocado) antes de incrustarse.")
vineta("Las capturas de perfiles (Mi perfil admin y técnico) se excluyeron del informe por contener DNI/teléfono/correo; se documentan por texto.")

# ================================================================== 5 SISTEMA
h1(5, "Identificación del sistema y tecnologías")
para("VERIFICADO (capturas y datos): el sistema se titula «SIR-UPSJB · Sistema de Incidencias» y "
     "corresponde a la Universidad Privada San Juan Bautista — Filial Ica. La identidad visual usa "
     "el logotipo institucional y una estética oscura con acento rojo UPSJB; los tokens de color "
     "declarados en el código (#E01B17/#FF3936 sobre fondo #0A0606) coinciden con lo renderizado.",
     align="j")
para("INFERENCIA (declarado por el proyecto y coherente con lo observado): el sistema está "
     "construido con Next.js (App Router) + React + TypeScript + Tailwind CSS, con Supabase como "
     "backend de datos y autenticación, y desplegado en Vercel. El middleware (proxy.ts) define "
     "guardias de sesión y de panel para las rutas /admin, /coordinador/, /tecnico/, "
     "/mis-incidencias, /notificaciones y /perfil, además de una guardia MFA en /verificar.",
     align="j")
tabla(
    ["Elemento", "Dato observado / declarado"],
    [
        ["URL de producción", "https://sir-upsjb.vercel.app"],
        ["Títulos de página", "«SIR-UPSJB · Sistema de Incidencias» + subtítulo por módulo"],
        ["Estados de incidencia", "Pendiente · Asignada · En proceso · En espera · Resuelta · Cerrada · Cancelada · Derivada (8)"],
        ["Tipos de incidencia", "9: Académica, Administrativa, Conectividad, Infraestructura, Limpieza, Mobiliario, Otro, Seguridad, Técnica"],
        ["Áreas responsables", "4: Biblioteca, Infraestructura, Sistemas, Soporte Técnico"],
        ["Códigos de reporte", "Formato INC-AAAA-NNNNNN (p. ej., INC-2026-000014)"],
        ["Códigos QR", "Formato ICA-<edificio>-<ambiente>-NNNN (p. ej., ICA-B-B102-0001)"],
        ["Catálogo de equipos", "11 categorías observadas en el módulo de equipos"],
        ["Acciones de auditoría", "13 tipos (p. ej., LOGIN, RESOLVER, CAMBIAR_ESTADO, MODIFICAR_CONFIGURACION, ANULAR)"],
        ["Rol SUPERVISOR", "Eliminado por migración 0023 del proyecto (verificado en repositorio)"],
    ],
    anchos=[5.0, 11.0], caption="Datos de identificación y catálogos del sistema", fuente=9.5,
)

# ================================================================== 6 ARQUITECTURA
h1(6, "Arquitectura general y flujo de navegación")
para("El flujo observado de navegación es el siguiente: un visitante sin sesión puede usar las "
     "páginas públicas (inicio, reportar, consultar, información). Al escanear el QR de un "
     "ambiente (/r/<código>) sin sesión, el sistema exige autenticación; con sesión activa se "
     "muestra un formulario de reporte en 3 pasos prellenado con el ambiente. Tras iniciar sesión, "
     "el enruteo por rol lleva a cada usuario a su panel (administrador, técnico o experiencia de "
     "reportante). VERIFICADO con sesiones reales; el detalle de guardias por ruta está en la "
     "sección 23.", align="j")
figura("D1_navegacion_general.png", "Flujo general de navegación observado (elaboración propia, 2026).", clave="D1", carpeta=DG, max_w=16, max_h=13)
para("Nota: el recuadro rojo indica la rama donde se verificó en producción que el escaneo sin "
     "sesión no procede al reporte sino a la exigencia de autenticación.", size=8.5, italic=True,
     color=GRIS_CLARO, align="c")
para("El panel administrativo, eje de la operación interna, se organiza en 15 accesos de menú "
     "(verificados uno a uno) que se agrupan en tres bandas: operación de incidencias y personas, "
     "catálogos maestros, y herramientas de análisis y control.", align="j")
figura("D2_modulos_admin.png", "Mapa de módulos del panel administrador (elaboración propia según el menú lateral observado).", clave="D2", carpeta=DG, max_w=16, max_h=13)

# ================================================================== 7 ENTORNO
h1(7, "Entorno de pruebas y cuentas utilizadas")
para("Se utilizaron dos cuentas legítimas facilitadas para la auditoría. Por confidencialidad, el "
     "informe no reproduce correos ni contraseñas; las identificamos como cuenta A y cuenta B.",
     align="j")
tabla(
    ["Cuenta", "Perfil/rol observado", "Uso en la auditoría"],
    [
        ["A — SUPER ADMIN", "Rol ADMINISTRADOR (verificado en base y en menú del panel)", "Exploración completa del panel administrativo y flujos públicos con sesión"],
        ["B — TÉCNICO", "Rol TÉCNICO · ficha TEC-002 · área Soporte Técnico (verificado)", "Exploración del panel técnico y pruebas de aislamiento de roles"],
    ],
    anchos=[3.5, 6.0, 6.5], caption="Cuentas usadas (sin credenciales en este documento)", fuente=9.5,
)
para("Condición del entorno al momento de la auditoría: 5 incidencias registradas (todas "
     "«Resuelta»), 7 usuarios activos, 3 técnicos operativos, 2 códigos QR activos sobre 4 "
     "ambientes, y sin acuerdos SLA configurados (valores «—» en el panel).", align="j")

# ================================================================== 8 PUBLICO
h1(8, "Experiencia pública")
h2("8.1 Página de inicio")
para("VERIFICADO: la portada pública presenta el logotipo UPSJB, el título «Sistema de "
     "Incidencias — Filial Ica», y accesos a Reportar incidencia, Consultar incidencia, Información "
     "e Iniciar sesión. El pie institucional muestra contacto (dirección, central telefónica, "
     "SAE/Soporte), enlaces oficiales y redes sociales.", align="j")
figura("01_inicio_publico.png", "Inicio público sin sesión (viewport 1365×768). Captura real de producción.", clave="01")
h2("8.2 Reportar incidencia y escáner QR")
para("VERIFICADO: /reportar muestra un escáner QR institucional con el aviso «Detección local · el "
     "video no sale de tu dispositivo» y estado «EN ESPERA» hasta abrir cámara. No se activó la "
     "cámara ni se envió ningún reporte (regla no destructiva).", align="j")
figura("59_publico_reportar.png", "Página pública /reportar con escáner QR en espera (botón de usuario censurado).", clave="59")
h2("8.3 Reporte vía QR de ambiente sin sesión")
para("VERIFICADO: la ruta /r/ICA-B-B102-0001 visitada sin sesión muestra la tarjeta «Inicia sesión "
     "para reportar — el ambiente fue identificado correctamente» y luego la aplicación redirige al "
     "inicio de sesión conservando el destino (?siguiente=/r/...). Este comportamiento coincide con "
     "la guardia declarada en el código y difiere del repositorio local, que muestra una pantalla "
     "propia de «login requerido» (véase hallazgo F12).", align="j")
figura("42_qr_ruta_r_ambiente.png", "Ruta /r/<código> sin sesión: el ambiente se identifica y se exige iniciar sesión.", clave="42")
h2("8.4 Formulario de reporte por QR (con sesión)")
para("VERIFICADO (sin envío): con sesión activa, /r/ICA-B-B102-0001 identifica el ambiente «Aula "
     "B-102 — Pabellón B · Primer piso» y presenta un formulario en 3 pasos (1 Incidencia, 2 "
     "Descripción, 3 Evidencia) con 9 tipos de incidencia, selección de problema dependiente del "
     "tipo, descripción limitada a 2000 caracteres y aviso de que al enviar se recibe un código "
     "para seguimiento. No se avanzó al envío final.", align="j")
figura("51_qr_formulario_reporte.png", "Formulario de reporte por QR: ambiente identificado y paso 1 de 3 (sin envío).", clave="51")
h2("8.5 Consultar incidencia (seguimiento público)")
para("FALLIDA (hallazgo F1): la consulta pública con códigos válidos del sistema (INC-2026-000014 "
     "y un segundo código registrado) devuelve el error genérico «No se pudo completar la consulta "
     "— tuvimos un problema temporal al verificar el código» en múltiples intentos, sin mostrar el "
     "estado del reporte. Con un código con formato válido pero inexistente se muestra el mismo "
     "mensaje, lo que impide distinguir «no existe» de «fallo del sistema». La consola del "
     "navegador no registró errores en ese flujo.", align="j")
figura("41b_seguimiento_error.png", "Seguimiento con código válido INC-2026-000014: error genérico (F1).", clave="41b")
figura("41c_seguimiento_resultado.png", "Segunda consulta con código válido: mismo error (F1).", clave="41c")
figura("41e_seguimiento_invalido.png", "Consulta con código inexistente: mismo mensaje genérico, sin distinción (F1).", clave="41e")
h2("8.6 Página de información")
para("VERIFICADO: /informacion explica el funcionamiento del sistema en tres pasos (escanear QR, "
     "describir qué pasó, seguir tu reporte), cómo reportar sin cuenta, preguntas frecuentes y "
     "notas de accesibilidad, privacidad («Solo se registra lo necesario…») y cobertura inicial "
     "de la Filial Ica.", align="j")
figura("57_publico_informacion_cen.png", "Página pública de información (captura viewport; botón de usuario censurado).", clave="57", max_w=16, max_h=19.5)
figura("57b_publico_informacion_full_cen.png", "Página pública de información completa (captura full; datos censurados).", clave="57b", max_h=17)

# ================================================================== 9 AUTH
h1(9, "Autenticación y sesión")
para("VERIFICADO: el inicio de sesión pide «Correo institucional» y «Contraseña», con "
     "recordatorio de que los estudiantes no necesitan cuenta para reportar o consultar. Con la "
     "cuenta A (rol ADMINISTRADOR) el acceso fue exitoso y redirigió al panel administrativo; con "
     "la cuenta B (rol TÉCNICO) redirigió al panel técnico. El cierre de sesión del SUPER ADMIN "
     "mostró el mensaje «Sesión cerrada correctamente.» y devolvió a /login?cerrado=1.", align="j")
figura("02_login.png", "Pantalla de inicio de sesión institucional (sin datos prellenados).", clave="02")
para("El enruteo post-login observado coincide con la lógica declarada (perfil + roles → "
     "homeDeRoles): administrador → /admin; técnico → /tecnico; reportante → /mis-incidencias. La "
     "autenticación real es gestionada por Supabase Auth (declarado por el proyecto; los campos de "
     "credenciales no se inspeccionaron más allá de la superficie).", align="j")
figura("D3_flujo_login.png", "Flujo de autenticación y enruteo por rol (elaboración propia según proxy.ts y sesiones reales).", clave="D3", carpeta=DG, max_w=16, max_h=11)
para("OBSERVACIÓN: la guardia MFA declarada en /verificar no está disponible en producción (véase "
     "hallazgo F6 y sección 23).", align="j", size=10)

# ================================================================== 10 DASHBOARD
h1(10, "Panel SUPER ADMIN — Dashboard administrativo")
para("VERIFICADO: el dashboard presenta cuatro KPI (5 incidencias abiertas, 7 usuarios activos, 3 "
     "técnicos operativos, 2 QR activos con 4 ambientes) y un bloque «SLA e indicadores de tiempo» "
     "con valores promedio «—» (sin acuerdos configurados), 0 activos fuera de SLA y el detalle "
     "«5 incidencias con SLA · 0 sin acuerdo aplicable». La leyenda declara que los valores son "
     "«configurables [no son política oficial UPSJB]».", align="j")
figura("03_admin_dashboard.png", "Dashboard administrativo con KPIs y panel SLA (encabezado censurado).", clave="03")
para("HALLAZGO F8 (verificado en captura): el KPI «Incidencias abiertas» marca 5, pero las 5 "
     "incidencias del sistema están en estado «Resuelta» (el listado con los estados se muestra "
     "en la sección 11.1). "
     "Semánticamente, «abiertas» debería excluir las resueltas; el indicador parece contar todas "
     "las incidencias registradas.", align="j")

# ================================================================== 11 INCIDENCIAS
h1(11, "Panel SUPER ADMIN — Gestión de incidencias")
h2("11.1 Listado y filtros")
para("VERIFICADO: /admin/incidencias lista las 5 incidencias con columnas de código, tipo, estado, "
     "prioridad, ambiente, responsable y reportante (datos personales atenuados en capturas). El "
     "listado incluye búsqueda y filtro por estado.", align="j")
figura("04_admin_incidencias.png", "Listado de incidencias del panel administrativo (nombres atenuados).", clave="04")
h2("11.2 Diálogo «Nueva incidencia» (solo lectura)")
para("VERIFICADO (sin envío): el diálogo permite elegir ambiente, tipo, subtipo, prioridad y "
     "descripción; declara el formato del código resultante INC-AAAA-NNNNNN. No se envió el "
     "formulario.", align="j")
figura("05_admin_incidencias_nueva_form.png", "Diálogo «Nueva incidencia» abierto (no enviado, por regla no destructiva).", clave="05")
h2("11.3 Diálogo «Editar incidencia» (solo lectura)")
para("VERIFICADO (sin guardado): el diálogo de edición de INC-2026-000014 muestra ambiente Aula "
     "B-102, tipo Infraestructura, subtipo «Luminaria fundida», prioridad Alta y descripción «No "
     "hay alumbrado», con nota de que el estado no se cambia aquí (deriva a asignar/estados) y que "
     "los cambios quedan en el historial y auditoría.", align="j")
figura("40_admin_editar_incidencia.png", "Diálogo «Editar — INC-2026-000014» (columnas de personas atenuadas).", clave="40")
h2("11.4 Ciclo de vida de la incidencia")
para("El catálogo de estados observado (8) y las transiciones visibles en la UI se esquematizan a "
     "continuación. Las 5 incidencias existentes al auditar estaban «Resuelta», con marca "
     "individual «Fuera de SLA» en reportes (sin acuerdos configurados).", align="j")
figura("D4_ciclo_incidencia.png", "Estados de la incidencia y entradas/salidas observadas (elaboración propia).", clave="D4", carpeta=DG, max_w=16, max_h=10)

# ================================================================== 12 USUARIOS
h1(12, "Panel SUPER ADMIN — Usuarios y roles")
h2("12.1 Módulo Usuarios")
para("VERIFICADO (solo lectura): /admin/usuarios lista 7 personas con columnas Usuario, Contacto, "
     "Roles, Estado, Registro y acciones (gestionar roles, suspender). Los datos personales "
     "(nombres, correos y documentos) fueron difuminados en las figuras; se conservan roles, "
     "estado y fechas por ser información operativa. La página declara que «las credenciales se "
     "gestionan exclusivamente en Supabase Auth» y que «ningún usuario puede quitarse su propio "
     "rol de administrador desde aquí».", align="j")
figura("06_admin_usuarios.png", "Módulo Usuarios (viewport; nombres y contactos censurados).", clave="06")
figura("06_admin_usuarios_full.png", "Módulo Usuarios (captura completa; nombres y contactos censurados).", clave="06full", max_h=16)
h2("12.2 Diálogo «Gestionar roles» (solo lectura)")
para("VERIFICADO: el diálogo explica que «el permiso efectivo del usuario es la unión de los "
     "permisos de todos sus roles» y que «al cambiar roles, su sesión se actualiza en el próximo "
     "refresh del token». HALLAZGO F7: el selector «Asignar rol» ofrece opciones "
     "ADMINISTRATIVO y SUPERVISOR, siendo que la migración 0023 del repositorio eliminó el rol "
     "SUPERVISOR; ofrecerlo en UI puede generar roles sin semántica vigente.", align="j")
figura("07_admin_usuarios_roles_dialogo_full.png", "Diálogo «Gestionar roles» con título y tabla censurados; selector de rol incluye SUPERVISOR (F7).", clave="07full", max_h=16)
h2("12.3 Módulo Roles y permisos")
para("VERIFICADO: /admin/roles muestra la matriz de roles (ADMINISTRADOR, COORDINADOR, TÉCNICO, "
     "ADMINISTRATIVO, DOCENTE, ESTUDIANTE) con sus permisos agrupados.", align="j")
figura("08_admin_roles.png", "Módulo «Roles y permisos» del panel administrativo.", clave="08")

# ================================================================== 13 NOTIF
h1(13, "Panel SUPER ADMIN — Notificaciones y preferencias")
para("VERIFICADO: el centro de notificaciones del usuario administrador muestra «10 notificaciones "
     "sin leer» con eventos como «Incidencia INC-2026-000012 resuelta» (fecha y estado Resuelta) y "
     "acciones «Marcar leída» / «Marcar todas como leídas». El panel «Preferencias» expone 10 "
     "interruptores individuales (mis reportes registrados; incidencias asignadas a mí; mis "
     "incidencias derivadas de área; cambios a «En proceso»; cambios a «En espera»; incidencias "
     "resueltas; cerradas; canceladas; comentarios en mis incidencias; alertas de SLA si atiendo "
     "incidencias), descritos como opt-out por evento.", align="j")
figura("09_admin_notificaciones.png", "Centro de notificaciones con eventos y acciones de marcaje.", clave="09")
figura("54b_preferencias_completo.png", "Preferencias de notificaciones con 10 interruptores (encabezado censurado).", clave="54b")

# ================================================================== 14 INFRA
h1(14, "Panel SUPER ADMIN — Infraestructura (8 catálogos)")
para("VERIFICADO: el hub de infraestructura agrupa 8 catálogos navegable: Ambientes, Pabellones, "
     "Pisos, Tipos de ambiente, Aulas, Laboratorios y Características (más el propio hub). Cada "
     "catálogo presenta tabla de registros con búsqueda, filtros y acciones; no se creó ni editó "
     "ningún registro.", align="j")
figura("11_admin_infraestructura_hub.png", "Hub de infraestructura con los catálogos del módulo.", clave="11")
figura("12_admin_ambientes.png", "Catálogo de ambientes (registros y filtros).", clave="12")
figura("13_admin_pabellones.png", "Catálogo de pabellones.", clave="13")
figura("16_admin_aulas.png", "Catálogo de aulas.", clave="16")
para("Los catálogos restantes (pisos, tipos de ambiente, laboratorios, características) se "
     "exploraron con el mismo patrón de UI; sus capturas están en el anexo B sin incrustarse para "
     "no duplicar contenido.", align="j", size=9.5, italic=True, color=GRIS_TXT)

# ================================================================== 15 EQUIPOS
h1(15, "Panel SUPER ADMIN — Equipos (7 catálogos)")
para("VERIFICADO: el hub de equipos agrupa: Lista de equipos, Marcas, Modelos, Categorías (11 "
     "registradas), Estados de equipo, Asignaciones y Movimientos. Las asignaciones vinculan "
     "equipos con ambientes/personal y los movimientos registran cambios de ubicación.", align="j")
figura("19_admin_equipos_hub.png", "Hub de equipos con los 7 catálogos del módulo.", clave="19")
figura("20_admin_equipos_lista.png", "Lista de equipos con filtros y acciones.", clave="20")
figura("25_admin_asignaciones.png", "Catálogo de asignaciones de equipos.", clave="25")
para("Los catálogos restantes (marcas, modelos, categorías, estados de equipo, movimientos) "
     "comparten el mismo patrón; capturas en el anexo B.", align="j", size=9.5, italic=True, color=GRIS_TXT)

# ================================================================== 16 QR
h1(16, "Panel SUPER ADMIN — Códigos QR")
para("VERIFICADO: el módulo gestiona los QR por ambiente con el formato ICA-<edificio>-<ambiente>-"
     "NNNN. Al auditar había 2 códigos activos sobre 4 ambientes (verificado también en base): "
     "ICA-B-B102-0001 (Aula B-102, Pabellón B · Primer piso) e ICA-B-OA1-0002 (Oficina "
     "Administración 1). La interfaz permite activar/rotar/impresión de stickers; no se ejecutó "
     "ninguna acción de rotación.", align="j")
figura("27_admin_qr.png", "Módulo de códigos QR con los activos por ambiente.", clave="27")

# ================================================================== 17 ORGANIZACION
h1(17, "Panel SUPER ADMIN — Organización (4 catálogos)")
para("VERIFICADO: el hub de organización agrupa Áreas (4: Biblioteca, Infraestructura, Sistemas, "
     "Soporte Técnico), Servicios, Especialidades y Técnicos. La ficha de técnicos declara "
     "«un perfil de usuario registrado como técnico en un área y sede (1:0..1)» y que «el rol "
     "TECNICO para el acceso al panel se asigna desde Usuarios». Se observaron 3 fichas operativas "
     "(TEC-001 Sistemas, TEC-002 y TEC-003 Soporte Técnico), con nombres y correos censurados en "
     "las capturas.", align="j")
figura("28_admin_organizacion_hub.png", "Hub de organización con áreas, servicios, especialidades y técnicos.", clave="28")
figura("29_admin_areas.png", "Catálogo de áreas responsables.", clave="29")
figura("32b_admin_tecnicos_full.png", "Fichas de técnicos (nombres y correos censurados; códigos TEC-001..003 visibles).", clave="32b", max_h=14)

# ================================================================== 18 CONFIG
h1(18, "Panel SUPER ADMIN — Configuración y SLA")
para("VERIFICADO: /admin/configuracion agrupa parámetros del sistema (nombre de sede, preferencias "
     "de notificación del flujo, catálogo UI) y /admin/sla presenta el panel de acuerdos de "
     "respuesta/atención/resolución. Al auditar no existían acuerdos configurados: los promedios "
     "del dashboard se muestran «—» y el detalle indica «0 sin SLA» junto a «5 incidencias con "
     "SLA», es decir, todas las incidencias quedan sin acuerdo aplicable y se marcan «Fuera de "
     "SLA» en reportes (véase F11).", align="j")
figura("33_admin_configuracion.png", "Panel de configuración del sistema.", clave="33")
figura("34_admin_sla.png", "Panel de acuerdos SLA (sin acuerdos configurados al auditar).", clave="34")

# ================================================================== 19 CATALOGO UI
h1(19, "Panel SUPER ADMIN — Catálogo UI")
para("HALLAZGO F9 (verificado): la herramienta «Catálogo UI» del sistema de diseño (temas, colores, "
     "componentes) está accesible en producción desde el menú del panel. Es útil para el equipo, "
     "pero expone superficie de desarrollo en el entorno público; se recomienda ocultarla o "
     "protegerla por permiso específico.", align="j")
figura("35_admin_catalogo_ui.png", "Catálogo UI del sistema de diseño accesible en producción (F9).", clave="35")

# ================================================================== 20 REPORTES
h1(20, "Panel SUPER ADMIN — Reportes y analítica")
para("VERIFICADO: la página calcula en base de datos (declarado «Agregación en base de datos con "
     "filtros server-side») y muestra: resumen (5 incidencias totales, 0 pendientes, 0 en proceso, "
     "0 cerradas/canceladas, 0 prioridad crítica, 0 derivadas), gráficos por estado, prioridad, "
     "tipo, área responsable, evolución mensual, por ambiente y equipos con más incidencias, "
     "tiempo de atención por servicio, y el detalle de incidencias con columna SLA individual "
     "«Fuera de SLA» para las 5. Incluye exportación CSV (no ejecutada).", align="j")
figura("36_admin_reportes.png", "Reportes y analítica (viewport superior).", clave="36")
figura("55_admin_reportes_full.png", "Reportes y analítica (captura completa; encabezado censurado).", clave="55full", max_h=19)

# ================================================================== 21 AUDITORIA
h1(21, "Panel SUPER ADMIN — Auditoría")
para("VERIFICADO: la auditoría se declara «registro append-only de acciones importantes: quién, "
     "cuándo, qué entidad y con qué valores. No puede editarse ni borrarse desde la aplicación». "
     "Ofrece filtros por acción, tabla afectada, rango de fechas y búsqueda por código o contenido "
     "JSON. En los eventos se observaron acciones del catálogo de 13 tipos (p. ej., "
     "MODIFICAR_CONFIGURACION sobre usuarios_roles con actor «Sistema (sin actor)», RESOLVER y "
     "CAMBIAR_ESTADO sobre incidencias). Los nombres de actor se censuraron en las figuras; la "
     "captura completa (56b) se excluyó del informe por contener decenas de nombres.", align="j")
figura("37_admin_auditoria.png", "Módulo de auditoría con filtros avanzados.", clave="37")
figura("56_admin_auditoria.png", "Eventos de auditoría recientes (nombres de actor censurados).", clave="56")

# ================================================================== 22 TECNICO
h1(22, "Panel TÉCNICO")
h2("22.1 Dashboard del técnico")
para("VERIFICADO: con la cuenta B el menú superior es Dashboard · Mis incidencias · Historial · "
     "Perfil (más campana de notificaciones). El dashboard muestra carga de trabajo: 0 disponibles "
     "en cola, 0 asignadas por aceptar, 0 en proceso, 0 en espera, 5 resueltas; y un bloque SLA con "
     "1 vencido, 0 en riesgo, 0 en tiempo, con la lista «Prioridad de atención» que incluye "
     "INC-2026-000010 (Alta · Resuelta · «Vencido · vence 16/10/2026, 06:46 a. m.»).", align="j")
figura("43_tecnico_dashboard.png", "Dashboard del técnico (nombre censurado).", clave="43")
h2("22.2 Cola e incidencias")
para("VERIFICADO: la vista de incidencias del técnico presenta la cola de atención y las "
     "incidencias asignadas; las tarjetas muestran código, tipo, descripción, ambiente y estado.",
     align="j")
figura("44_tecnico_incidencias.png", "Vista de incidencias del panel técnico.", clave="44")
h2("22.3 Detalle de incidencia (bloqueo inesperado)")
para("FALLIDA (hallazgo F2): al abrir la ficha de INC-2026-000010, la base de datos registra una "
     "asignación activa a nombre de la cuenta B (tabla incidencia_asignaciones, activa=true, "
     "verificado por consulta de solo lectura), pero la UI responde «Incidencia no disponible — la "
     "incidencia no existe o no está asignada a tu nombre… Solo puedes atender incidencias con "
     "asignación activa a tu nombre». El detalle técnico quedó bloqueado pese a la asignación "
     "vigente.", align="j")
figura("45_tecnico_detalle_incidencia.png", "Detalle bloqueado con mensaje «Incidencia no disponible» (F2).", clave="45")
figura("46_tecnico_detalle_inc10.png", "Intento de apertura de INC-2026-000010: bloqueo pese a asignación activa en base (F2).", clave="46")
h2("22.4 Historial de atención")
para("OBSERVACIÓN/HALLAZGO F3: el historial del técnico lista 4 incidencias (INC-2026-000011 a "
     "INC-2026-000014) que, según la base, tienen asignaciones activas asociadas a otra cuenta "
     "técnica, con la etiqueta «Atención aceptada» fechada en la fecha de reporte. Esto expone al "
     "técnico registros de atención de un tercero y sugiere que el criterio de filtrado del "
     "historial usa otro campo (p. ej., responsable del flujo) en lugar de la asignación del "
     "usuario actual.", align="j")
figura("47_tecnico_historial.png", "Historial de atención con incidencias de otro técnico (F3).", clave="47")

# ================================================================== 23 ROLES
h1(23, "Aislamiento de roles y seguridad de rutas")
para("VERIFICADO: se probaron accesos cruzados con ambas sesiones legítimas. El bloqueo funciona "
     "en dirección técnica (un técnico no entra a /admin), aunque con detalles de mensaje y "
     "rutas que conviene pulir (F4, F5, F6, F10).", align="j")
figura("49_tecnico_acceso_restringido_admin.png", "TÉCNICO → /admin: página «Acceso restringido» (con mensaje contradictorio, F10).", clave="49")
figura("50_tecnico_acceso_restringido_coordinador.png", "TÉCNICO → /coordinador (exacto): 404 «Página no encontrada» (F5).", clave="50")
figura("52_tecnico_notificaciones.png", "TÉCNICO → /notificaciones: acceso restringido, pese a que el badge del técnico enlaza aquí (F4).", clave="52")
figura("53_tecnico_mis_incidencias.png", "TÉCNICO → /mis-incidencias: acceso restringido (el técnico no reporta con su cuenta).", clave="53")
figura("58_verificar_mfa.png", "Guardia MFA /verificar con sesión activa: 404 «Página no encontrada» (F6).", clave="58")
para("El comparativo por navegación real se resume en el diagrama D5 y en la tabla siguiente. El "
     "comportamiento coincide con el proxy declarado: las rutas de panel /admin, /coordinador/, "
     "/tecnico/, /mis-incidencias, /notificaciones y /perfil están protegidas por guardia de "
     "sesión y de rol; /verificar es la guardia MFA prevista (no desplegada).", align="j")
figura("D5_roles_paneles.png", "Comparativo de accesos verificados por rol (navegación real en producción).", clave="D5", carpeta=DG, max_w=16, max_h=12)
tabla(
    ["Ruta probada", "SUPER ADMIN", "TÉCNICO", "Estado"],
    [
        ["/admin/* (15 módulos)", "Acceso completo", "Redirección a /acceso-restringido", "Correcto"],
        ["/tecnico (exacto)", "404", "404", "Sin página propia"],
        ["/coordinador (exacto)", "404", "404", "Sin página propia"],
        ["/mis-incidencias", "Acceso (panel reportante)", "Redirección a /acceso-restringido", "Correcto"],
        ["/perfil", "Acceso (datos personales)", "Acceso (datos personales)", "Correcto"],
        ["/notificaciones", "Acceso (10 sin leer)", "Redirección a /acceso-restringido", "Ruptura de flujo (F4)"],
        ["/r/<código> con sesión", "Formulario QR 3 pasos", "Formulario QR 3 pasos", "Correcto"],
        ["/verificar", "404", "404", "Fallo (F6)"],
    ],
    anchos=[4.6, 4.2, 4.8, 2.4], caption="Comparativo de accesos por rol (verificado 16/11/2026)", fuente=8.5,
)
para("HALLAZGO F10 (inferencia técnica con evidencia en captura): el guard de layout redirige a "
     "/acceso-restringido?panel=<panel del visitante>; por ello un técnico que intenta /admin ve "
     "«Esta sección está reservada a técnicos», frase contradictoria. Lo esperable sería nombrar "
     "al panel al que se intentó entrar («reservada a administradores»).", align="j")

# ================================================================== 24 MOVIL
h1(24, "Experiencia móvil (responsive)")
para("VERIFICADO en viewport 390×844 (Chromium): la portada pública y el login adaptan su "
     "composición con menú hamburguesa; el panel administrativo móvil muestra el header compacto "
     "con chip de rol («ADMIN»), navegación por píldoras desplazables y las tarjetas KPI apiladas. "
     "No se detectaron superposiciones ni contenido cortado en las pantallas probadas.", align="j")
figura("60_movil_inicio.png", "Portada pública en móvil 390×844.", clave="60", max_w=9.0)
figura("61_movil_login.png", "Panel en móvil: header compacto con chip de rol y navegación por píldoras.", clave="61", max_w=9.0)
figura("62_movil_admin_dashboard.png", "Dashboard administrativo en móvil (KPIs apilados).", clave="62", max_w=9.0)

# ================================================================== 25 HALLAZGOS
h1(25, "Hallazgos y observaciones")
para("Los hallazgos se clasifican por severidad (Alta/Media/Baja) y por naturaleza (Funcional, "
     "Datos, UX, Despliegue). «Verificado» indica reproducción con captura; las referencias a "
     "código son inferencias técnicas de soporte.", align="j")
tabla(
    ["ID", "Hallazgo", "Severidad", "Naturaleza", "Evidencia"],
    [
        ["F1", "El seguimiento público no muestra el estado del reporte con códigos válidos: error genérico reproducible", "Alta", "Funcional", frango("41b", "41e") + "; PT-31"],
        ["F2", "Detalle técnico bloqueado para INC-2026-000010 con asignación activa a nombre del técnico (BD: activa=true)", "Alta", "Funcional/Datos", fg("45") + ", " + fg("46") + "; PT-22; BD"],
        ["F3", "Historial del técnico lista incidencias atendidas por otra cuenta técnica (con etiqueta «Atención aceptada»)", "Media", "Datos/Privacidad", fg("47") + "; PT-23; BD"],
        ["F4", "El badge de notificaciones del técnico enlaza a /notificaciones, que le responde acceso restringido", "Baja", "UX", fg("52") + "; PT-26"],
        ["F5", "Las rutas de panel exactas /tecnico y /coordinador devuelven 404 (no existen como página)", "Baja", "UX", fg("50") + "; PT-25"],
        ["F6", "La guardia MFA /verificar no está disponible en producción (404 con sesión activa)", "Media", "Despliegue", fg("58") + "; PT-28"],
        ["F7", "El selector de roles ofrece ADMINISTRATIVO y SUPERVISOR aunque SUPERVISOR fue eliminado (migración 0023)", "Media", "Datos", fg("07full") + "; PT-07"],
        ["F8", "KPI «Incidencias abiertas» = 5 cuando las 5 incidencias están «Resuelta»", "Media", "Datos/UX", fg("03") + ", " + fg("55full") + "; PT-03"],
        ["F9", "Catálogo UI (herramienta de desarrollo) accesible en producción desde el menú admin", "Media", "Despliegue", fg("35") + "; PT-15"],
        ["F10", "Mensaje de acceso restringido usa el panel del visitante: «reservada a técnicos» al intentar /admin", "Baja", "UX", fg("49") + "; código session.ts"],
        ["F11", "SLA sin acuerdos configurados: promedios «—», 5 incidencias con SLA y 0 sin acuerdo; todo «Fuera de SLA»", "Media", "Datos/UX", fg("03") + ", " + fg("34") + ", " + fg("55full") + "; PT-14"],
        ["F12", "Despliegue difiere del repositorio en /r/<código> sin sesión (redirige a /login?siguiente=…)", "Baja", "Despliegue", fg("42") + "; PT-29"],
    ],
    anchos=[1.2, 7.3, 1.9, 2.6, 3.0], caption="Matriz de hallazgos (severidad y evidencia)", fuente=8.0,
    align_col0=[0, 2],
)
h2("25.1 Detalle de los hallazgos de severidad alta")
para(f"F1 — Seguimiento público (Alta). La consulta de estado es uno de los dos compromisos "
     f"centrales de la experiencia pública («Con él puedes consultar en cualquier momento el estado "
     f"y el historial de atención»). Con dos códigos válidos del sistema el resultado fue el error "
     f"«No se pudo completar la consulta» de forma reiterada ({frango('41b','41c')}), y el mensaje "
     f"idéntico para códigos inexistentes ({fg('41e')}) impide al usuario saber si su código es "
     f"válido. La consola no registró errores visibles. Se recomienda investigar el endpoint de "
     f"consulta pública y diferenciar «no encontrado» de «error temporal».", align="j")
para(f"F2 — Detalle técnico con asignación activa (Alta). La cuenta B posee asignación activa "
     f"sobre INC-2026-000010 según la base (incidencia_asignaciones), pero la UI la declara «no "
     f"disponible» ({fg('45')}, {fg('46')}). El técnico queda imposibilitado de ejecutar su flujo "
     f"de atención sobre la incidencia que le corresponde. Se recomienda revisar la consulta de "
     f"detalle del panel técnico (posible filtro por estado de la incidencia o por columna "
     f"equivocada de asignación).", align="j")
h2("25.2 Observaciones positivas verificadas")
vineta("Aislamiento de roles efectivo en la dirección admin←técnico y en las rutas de reportante para el técnico.")
vineta("Catálogos completos y consistentes en los tres hubs (infraestructura 8, equipos 7, organización 4).")
vineta("Auditoría append-only con filtros avanzados y eventos poblados por el sistema.")
vineta("Formulario por QR prellena el ambiente y limita la entrada (3 pasos, 2000 caracteres).")
vineta("Preferencias de notificación granulares (10 interruptores) con semántica opt-out por evento.")
vineta("Responsive correcto en las pantallas probadas (390×844).")

# ================================================================== 26 PRUEBAS
h1(26, "Matriz de pruebas")
para("Estados: EXITOSA (comportamiento verificado correcto o bloqueo esperado), FALLIDA "
     "(funcionalidad con defecto), NO VERIFICADA (no fue posible/permitido), NO APLICABLE (fuera "
     "del alcance no destructivo). «Fig.» refiere a las figuras de este informe.", align="j")
def color_estado(j, val):
    if j == 3:
        if val.startswith("EXITOSA"): return VERDE
        if val.startswith("FALLIDA"): return ROJO
        if val.startswith("NO VERIFICADA"): return NARANJA
        return GRIS_CLARO
    return NEGRO
tabla(
    ["ID", "Caso de prueba", "Perfil", "Estado", "Evidencia"],
    [
        ["PT-01", "Inicio público accesible sin sesión", "Público", "EXITOSA", fg("01")],
        ["PT-02", "Inicio de sesión cuenta SUPER ADMIN", "ADMIN", "EXITOSA", fg("02") + "; D3"],
        ["PT-03", "Dashboard administrativo (KPIs y SLA)", "ADMIN", "EXITOSA (F8 en KPI)", fg("03")],
        ["PT-04", "Recorrido de los 15 accesos del menú admin", "ADMIN", "EXITOSA", fg("04") + "–" + fg("56")],
        ["PT-05", "Diálogo «Nueva incidencia» (solo lectura)", "ADMIN", "EXITOSA", fg("05")],
        ["PT-06", "Diálogo «Editar incidencia» (solo lectura)", "ADMIN", "EXITOSA", fg("40")],
        ["PT-07", "Diálogo «Gestionar roles» (solo lectura)", "ADMIN", "EXITOSA (F7 en selector)", fg("07full")],
        ["PT-08", "Creación real de usuarios/incidencias", "ADMIN", "NO APLICABLE", "—"],
        ["PT-09", "Notificaciones y 10 preferencias", "ADMIN", "EXITOSA", fg("09") + ", " + fg("54b")],
        ["PT-10", "Infraestructura: 8 catálogos", "ADMIN", "EXITOSA", frango("11", "16")],
        ["PT-11", "Equipos: 7 catálogos", "ADMIN", "EXITOSA", frango("19", "25")],
        ["PT-12", "Códigos QR activos por ambiente", "ADMIN", "EXITOSA", fg("27") + "; BD"],
        ["PT-13", "Organización: áreas/servicios/especialidades/técnicos", "ADMIN", "EXITOSA", frango("28", "32b")],
        ["PT-14", "Configuración y panel SLA", "ADMIN", "EXITOSA (F11 datos)", fg("33") + ", " + fg("34")],
        ["PT-15", "Catálogo UI en producción", "ADMIN", "EXITOSA (hallazgo F9)", fg("35")],
        ["PT-16", "Reportes y analítica", "ADMIN", "EXITOSA", fg("36") + ", " + fg("55full")],
        ["PT-17", "Auditoría con filtros", "ADMIN", "EXITOSA", fg("37") + ", " + fg("56")],
        ["PT-18", "Menú de usuario y cierre de sesión", "ADMIN", "EXITOSA", "Logout verificado; 39 en anexo"],
        ["PT-19", "Inicio de sesión cuenta TÉCNICO", "TEC", "EXITOSA", fg("43")],
        ["PT-20", "Cola/incidencias del técnico", "TEC", "EXITOSA", fg("44")],
        ["PT-21", "Detalle de incidencia no asignada", "TEC", "EXITOSA (bloqueo correcto)", fg("45")],
        ["PT-22", "Detalle INC-2026-000010 con asignación activa", "TEC", "FALLIDA (F2)", fg("46") + "; BD"],
        ["PT-23", "Historial de atención del técnico", "TEC", "EXITOSA (con F3)", fg("47")],
        ["PT-24", "TÉCNICO → /admin", "TEC", "EXITOSA (bloqueo correcto)", fg("49")],
        ["PT-25", "TÉCNICO → /coordinador", "TEC", "EXITOSA (404)", fg("50")],
        ["PT-26", "TÉCNICO → /notificaciones", "TEC", "FALLIDA (F4)", fg("52")],
        ["PT-27", "TÉCNICO → /mis-incidencias", "TEC", "EXITOSA (bloqueo por diseño)", fg("53")],
        ["PT-28", "Guardia /verificar con sesión", "Ambos", "FALLIDA (F6)", fg("58")],
        ["PT-29", "/r/<código> sin sesión exige login", "Público", "EXITOSA", fg("42")],
        ["PT-30", "Formulario QR de 3 pasos (sin envío)", "ADMIN", "EXITOSA", fg("51")],
        ["PT-31", "Seguimiento con códigos válidos", "ADMIN", "FALLIDA (F1)", frango("41b", "41c") + ", " + fg("41e")],
        ["PT-32", "Seguimiento con código inexistente", "ADMIN", "EXITOSA (mensaje genérico)", fg("41e")],
        ["PT-33", "Responsive 390×844 (3 pantallas)", "ADMIN", "EXITOSA", frango("60", "62")],
        ["PT-34", "Exportación CSV de reportes", "ADMIN", "NO VERIFICADA", "—"],
        ["PT-35", "Flujo OTP/MFA institucional", "—", "NO VERIFICADA", "docs del proyecto"],
        ["PT-36", "Perfil COORDINADOR", "—", "NO VERIFICADA (sin cuenta)", "—"],
    ],
    anchos=[1.4, 6.6, 1.8, 3.6, 2.6], caption="Matriz de pruebas ejecutadas (36 casos)", fuente=8.0,
    color_fn=color_estado, align_col0=[0, 2],
)

# ================================================================== 27 LIMITACIONES
h1(27, "Limitaciones de la auditoría")
vineta("Regla no destructiva: no se crearon, editaron, eliminaron ni enviaron registros; por ello los flujos de escritura (ABM de catálogos, envío de reportes, resolución, cierre, derivación) no fueron probados end-to-end.", "Alcance operativo: ")
vineta("Solo se disponía de cuentas SUPER ADMIN y TÉCNICO; el rol COORDINADOR y la experiencia de reportante (estudiante/docente) no pudieron verificarse con sesión propia.", "Cuentas: ")
vineta("Exploración con Chromium (Playwright MCP) en un único día (16/11/2026); no se probaron otros navegadores, dispositivos físicos ni condiciones de red adversas.", "Navegador y momento: ")
vineta("Las capturas de Mi perfil (admin y técnico) se excluyeron del informe por contener DNI/teléfono/correo; su contenido se describe por texto. La captura completa de auditoría (56b) no se incrustó por la densidad de nombres de actores.", "Censura: ")
vineta("El contraste con la base de datos se limitó a consultas de solo lectura de tablas puntuales (roles, asignaciones, QR); no se auditaron políticas RLS ni funciones RPC en ejecución.", "Datos: ")
vineta("El comportamiento de seguimiento público (F1) fue reproducido varias veces, pero no se analizó el tráfico de red ni los logs del servidor para identificar la causa raíz.", "Diagnóstico: ")
vineta("El sistema desplegado puede diferir del repositorio en detalles (ya evidenciado en F12); las inferencias de código se basan en el repo local.", "Despliegue: ")

# ================================================================== 28 CONCLUSIONES
h1(28, "Conclusiones")
para("El sistema SIR-UPSJB presenta una base arquitectónica sólida y una experiencia de panel "
     "administrativa completa: 15 módulos operativos, catálogos exhaustivos de infraestructura, "
     "equipos y organización, notificaciones con preferencias granulares, reportes con agregación "
     "en base y un registro de auditoría append-only con filtros. El aislamiento de roles entre "
     "paneles funciona y la experiencia pública comunica bien el proceso de reporte.", align="j")
para("Sin embargo, dos defectos de severidad alta golpean justo los compromisos centrales del "
     "producto: el ciudadano no puede consultar el estado de su reporte (F1) y el técnico no puede "
     "atender la incidencia que la base le asigna (F2). A ello se suman defectos de coherencia de "
     "datos (KPI de incidencias abiertas, SLA sin acuerdos que marca todo «Fuera de SLA», roles "
     "eliminados aún ofrecidos en UI) y de higiene de despliegue (catálogo UI expuesto, guardia "
     "MFA ausente). Ninguno de los bloqueos cruzados de roles representó una brecha de seguridad "
     "durante las pruebas.", align="j")

# ================================================================== 29 RECOMENDACIONES
h1(29, "Recomendaciones")
tabla(
    ["Prioridad", "Recomendación", "Hallazgos asociados"],
    [
        ["P1 (inmediata)", "Investigar y corregir el endpoint de consulta pública del seguimiento; diferenciar mensajes «no existe» vs «error temporal».", "F1"],
        ["P1 (inmediata)", "Corregir la consulta de detalle del panel técnico para respetar asignaciones activas (incidencia_asignaciones).", "F2"],
        ["P2 (corto plazo)", "Filtrar el historial por la asignación del usuario autenticado; ocultar registros de otros técnicos.", "F3"],
        ["P2 (corto plazo)", "Unificar semántica del KPI «incidencias abiertas» (excluir resueltas/cerradas) y cargar acuerdos SLA o ajustar etiquetas.", "F8, F11"],
        ["P2 (corto plazo)", "Quitar SUPERVISOR del selector de roles o restaurar su semántica; revisar ADMINISTRATIVO.", "F7"],
        ["P3 (planificado)", "Desplegar la guardia MFA (/verificar) o retirar la referencia del middleware; reenlazar el badge de notificaciones del técnico a una ruta accesible.", "F6, F4"],
        ["P3 (planificado)", "Ocultar/proteger Catálogo UI en producción con permiso específico; corregir el mensaje de /acceso-restringido usando el panel objetivo; registrar rutas /tecnico y /coordinador con páginas reales o redirección amable.", "F9, F10, F5"],
        ["P3 (planificado)", "Sincronizar repositorio y despliegue para el flujo /r/<código> sin sesión y documentar la diferencia en el informe de deploy.", "F12"],
    ],
    anchos=[2.6, 10.0, 3.4], caption="Recomendaciones priorizadas", fuente=8.5,
)

# ================================================================== 30 REFERENCIAS
h1(30, "Referencias y anexos")
h2("30.1 Documentos y artefactos del proyecto referenciados")
vineta("docs/INFORME-DEPLOY.md — estado de despliegue, stack y limitaciones declaradas.")
vineta("docs/AUTENTICACION-INSTITUCIONAL.md — diseño del flujo OTP/MFA (migraciones 0026/0027) pendiente de despliegue.")
vineta("docs/MATRIZ-PRUEBAS.md — guía de pruebas del proyecto.")
vineta("proxy.ts — guardias de sesión, de panel y de rutas RUTAS_PANEL.")
vineta("lib/auth/session.ts — guard de layout y redirección a /acceso-restringido?panel=…")
vineta("supabase/migrations/0023_eliminar_rol_supervisor.sql — eliminación del rol SUPERVISOR.")
h2("30.2 Anexo A — Diagramas del informe")
para(f"D1 Navegación general ({fg('D1')}) · D2 Módulos del panel admin ({fg('D2')}) · "
     f"D3 Flujo de autenticación ({fg('D3')}) · D4 Ciclo de la incidencia ({fg('D4')}) · "
     f"D5 Roles y paneles ({fg('D5')}). Archivos fuente: documentacion/evidencias/diagramas/.",
     align="j", size=9.5)
h2("30.3 Anexo B — Índice de evidencias (documentacion/evidencias/)")
para("Se listan todas las capturas recolectadas. «Incrustada» = figura de este informe; "
     "«Censurada» = difuminado aplicado antes de incrustar; «Anexo» = recolectada, no incrustada; "
     "«Excluida» = contiene datos personales no censurables por segmento (perfiles) o densidad de "
     "nombres (auditoría completa).", align="j", size=9.5)
anexo = [
    ["01_inicio_publico.png", "Inicio público", f"Incrustada ({fg('01')})"],
    ["02_login.png", "Login institucional", f"Incrustada ({fg('02')})"],
    ["03_admin_dashboard.png", "Dashboard admin", f"Censurada, incrustada ({fg('03')})"],
    ["04..05", "Incidencias + diálogo nueva", f"Censuradas, incrustadas ({fg('04')}–{fg('05')})"],
    ["06 / 06_full", "Usuarios (viewport y completa)", f"Censuradas, incrustadas ({fg('06')}, {fg('06full')})"],
    ["07 / 07_full", "Diálogo roles (viewport y completa)", f"Censuradas, incrustadas ({fg('07full')})"],
    ["08_admin_roles.png", "Roles y permisos", f"Incrustada ({fg('08')})"],
    ["09 / 54 / 54b", "Notificaciones y preferencias", f"Censuradas, incrustadas ({fg('09')}, {fg('54b')})"],
    ["10_admin_mis_incidencias.png", "Mis incidencias (admin)", "Anexo"],
    ["11..18", "Infraestructura (8 capturas)", f"Censuradas; 4 incrustadas ({fg('11')}–{fg('16')})"],
    ["19..26", "Equipos (8 capturas)", f"Censuradas; 3 incrustadas ({fg('19')}–{fg('25')})"],
    ["27_admin_qr.png", "Códigos QR", f"Incrustada ({fg('27')})"],
    ["28..31 / 32 / 32b_full", "Organización y técnicos", f"Censuradas; 3 incrustadas ({fg('28')}–{fg('32b')})"],
    ["33 / 34", "Configuración y SLA", f"Incrustadas ({fg('33')}, {fg('34')})"],
    ["35_admin_catalogo_ui.png", "Catálogo UI", f"Incrustada ({fg('35')})"],
    ["36 / 55_full", "Reportes (viewport y completa)", f"Censuradas, incrustadas ({fg('36')}, {fg('55full')})"],
    ["37 / 56 / 56b", "Auditoría", f"Censuradas; 2 incrustadas ({fg('37')}, {fg('56')}); 56b excluida (nombres)"],
    ["38 / 38b / 48", "Mi perfil (admin y técnico)", "Excluidas por datos personales (DNI/teléfono/correo)"],
    ["39_admin_menu_usuario.png", "Menú de usuario", "Censurada, anexo"],
    ["40_admin_editar_incidencia.png", "Diálogo editar", f"Censurada, incrustada ({fg('40')})"],
    ["41", "Detalle (duplicado de 41b)", "Excluida por duplicidad"],
    ["41b..41e", "Seguimiento (4 intentos)", f"Censuradas, incrustadas ({fg('41b')}–{fg('41e')})"],
    ["42_qr_ruta_r_ambiente.png", "QR sin sesión", f"Incrustada ({fg('42')})"],
    ["43..47", "Panel técnico (5 capturas)", f"Censuradas, incrustadas ({fg('43')}–{fg('47')})"],
    ["49 / 50 / 52 / 53 / 58", "Aislamiento y 404", f"Incrustadas ({fg('49')}–{fg('58')})"],
    ["51_qr_formulario_reporte.png", "Formulario QR 3 pasos", f"Incrustada ({fg('51')})"],
    ["57 / 57b", "Información (viewport y completa)", f"Censuradas e incrustadas ({fg('57')} y {fg('57b')})"],
    ["59_publico_reportar.png", "Escáner QR", f"Censurada, incrustada ({fg('59')})"],
    ["60..62", "Móvil 390×844", f"Incrustadas ({fg('60')}–{fg('62')})"],
]
tabla(["Archivo(s)", "Contenido", "Tratamiento"], anexo,
      anchos=[4.6, 5.4, 6.0], caption="Índice de evidencias y su tratamiento", fuente=8.0)
para("Fin del informe. Documento generado a partir de evidencia real de producción; ninguna cifra "
     "o captura fue simulada.", size=9, italic=True, color=GRIS_CLARO, align="c", space_before=14)

doc.save(SALIDA)
print("DOCX generado:", SALIDA)
print(f"Figuras: {fig_n} · Tablas: {tab_n}")
