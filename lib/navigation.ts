import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  Cpu,
  History,
  Home,
  Info,
  LayoutDashboard,
  Palette,
  LogIn,
  QrCode,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export type AppContext = "public" | "usuario" | "tecnico" | "coordinador" | "admin";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Coincidencia exacta (para la raíz de cada panel). */
  exact?: boolean;
}

/**
 * Área funcional del sidebar. Agrupa módulos por responsabilidad real:
 * operación diaria, infraestructura, administración, analítica y cuenta.
 * Los hrefs deben existir ya en contextNav: no se inventan módulos ni permisos.
 */
export interface NavGroup {
  id: string;
  titulo: string;
  icon: LucideIcon;
  hrefs: string[];
  /** Grupo abierto por defecto en el primer render. */
  abierto?: boolean;
}

/** Navegación pública (§53 del Plan Maestro). */
export const publicNav: NavItem[] = [
  { href: "/", label: "Inicio", icon: Home, exact: true },
  { href: "/reportar", label: "Reportar incidencia", icon: QrCode },
  { href: "/seguimiento", label: "Consultar incidencia", icon: Search },
  { href: "/informacion", label: "Información", icon: Info },
];

/** Navegación por contexto autenticado (estructura Fase 1; la protección de rutas llega en la Fase 3). */
export const contextNav: Record<
  Exclude<AppContext, "public">,
  NavItem[]
> = {
  usuario: [
    { href: "/mis-incidencias", label: "Mis incidencias", icon: ClipboardList },
    { href: "/notificaciones", label: "Notificaciones", icon: Bell },
    { href: "/perfil", label: "Perfil", icon: User },
  ],
  tecnico: [
    { href: "/tecnico/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/tecnico/incidencias", label: "Mis incidencias", icon: ClipboardList },
    { href: "/tecnico/historial", label: "Historial", icon: History },
    { href: "/tecnico/notificaciones", label: "Notificaciones", icon: Bell },
    { href: "/tecnico/perfil", label: "Perfil", icon: User },
  ],
  coordinador: [
    { href: "/coordinador/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/coordinador/incidencias", label: "Incidencias", icon: ClipboardList },
    { href: "/coordinador/notificaciones", label: "Notificaciones", icon: Bell },
    { href: "/coordinador/perfil", label: "Perfil", icon: User },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/admin/incidencias", label: "Incidencias", icon: ClipboardList },
    { href: "/admin/mis-incidencias", label: "Mis incidencias", icon: ClipboardList },
    { href: "/admin/notificaciones", label: "Notificaciones", icon: Bell },
    { href: "/admin/usuarios", label: "Usuarios", icon: Users },
    { href: "/admin/roles", label: "Roles y permisos", icon: ShieldCheck },
    { href: "/admin/infraestructura", label: "Infraestructura", icon: Building2 },
    { href: "/admin/equipos", label: "Equipos", icon: Cpu },
    { href: "/admin/qr", label: "Códigos QR", icon: QrCode },
    { href: "/admin/organizacion", label: "Organización", icon: Boxes },
    { href: "/admin/configuracion", label: "Configuración", icon: Settings },
    { href: "/admin/ui", label: "Catálogo UI", icon: Palette },
    { href: "/admin/reportes", label: "Reportes", icon: BarChart3 },
    { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText },
    { href: "/admin/perfil", label: "Mi perfil", icon: User },
  ],
};

export const loginNavItem: NavItem = { href: "/login", label: "Iniciar sesión", icon: LogIn };

/**
 * Navegación agrupada por áreas y responsabilidades, por rol.
 * Cada href se resuelve contra contextNav para conservar etiqueta e icono.
 */
export const navGroups: Record<Exclude<AppContext, "public">, NavGroup[]> = {
  admin: [
    {
      id: "general",
      titulo: "General",
      icon: Home,
      hrefs: ["/admin", "/admin/notificaciones", "/admin/mis-incidencias"],
      abierto: true,
    },
    {
      id: "incidencias",
      titulo: "Gestión de incidencias",
      icon: ClipboardList,
      hrefs: ["/admin/incidencias"],
      abierto: false,
    },
    {
      id: "infraestructura",
      titulo: "Infraestructura",
      icon: Building2,
      hrefs: ["/admin/infraestructura", "/admin/equipos", "/admin/qr"],
      abierto: false,
    },
    {
      id: "organizacion",
      titulo: "Organización",
      icon: Boxes,
      hrefs: ["/admin/organizacion"],
      abierto: false,
    },
    {
      id: "administracion",
      titulo: "Administración",
      icon: ShieldCheck,
      hrefs: ["/admin/usuarios", "/admin/roles", "/admin/configuracion", "/admin/ui"],
      abierto: false,
    },
    {
      id: "analitica",
      titulo: "Analítica y control",
      icon: BarChart3,
      hrefs: ["/admin/reportes", "/admin/auditoria"],
      abierto: false,
    },
    {
      id: "cuenta",
      titulo: "Cuenta",
      icon: User,
      hrefs: ["/admin/perfil"],
      abierto: false,
    },
  ],
  tecnico: [
    {
      id: "operacion",
      titulo: "Operación técnica",
      icon: LayoutDashboard,
      hrefs: ["/tecnico/dashboard", "/tecnico/incidencias", "/tecnico/historial"],
      abierto: true,
    },
    {
      id: "avisos",
      titulo: "Avisos",
      icon: Bell,
      hrefs: ["/tecnico/notificaciones"],
      abierto: true,
    },
    {
      id: "cuenta",
      titulo: "Cuenta",
      icon: User,
      hrefs: ["/tecnico/perfil"],
      abierto: true,
    },
  ],
  coordinador: [
    {
      id: "operacion",
      titulo: "Coordinación",
      icon: LayoutDashboard,
      hrefs: ["/coordinador/dashboard", "/coordinador/incidencias"],
      abierto: true,
    },
    {
      id: "avisos",
      titulo: "Avisos",
      icon: Bell,
      hrefs: ["/coordinador/notificaciones"],
      abierto: true,
    },
    {
      id: "cuenta",
      titulo: "Cuenta",
      icon: User,
      hrefs: ["/coordinador/perfil"],
      abierto: true,
    },
  ],
  usuario: [
    {
      id: "actividad",
      titulo: "Mi actividad",
      icon: ClipboardList,
      hrefs: ["/mis-incidencias", "/notificaciones"],
      abierto: true,
    },
    {
      id: "cuenta",
      titulo: "Cuenta",
      icon: User,
      hrefs: ["/perfil"],
      abierto: true,
    },
  ],
};
