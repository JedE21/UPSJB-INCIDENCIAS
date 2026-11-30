import type { Metadata } from "next";
import { SolicitudesAccesoClient } from "./solicitudes-acceso-client";
import { getSesion } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Solicitudes de acceso — Admin" };

interface SolicitudAcceso {
  perfil_id: string;
  correo: string;
  origen: string;
  estado: "pendiente" | "aprobado" | "rechazado";
  verificado_en: string | null;
  referencia: string | null;
  nombres: string;
  apellido_paterno: string;
  correo_login: string;
  creado_en: string;
}

interface Props {
  searchParams: Promise<{ estado?: string; tipo?: string }>;
}

export default async function AdminSolicitudesAccesoPage({ searchParams }: Props) {
  const sesion = await getSesion();
  if (!sesion?.roles.includes("ADMINISTRADOR")) redirect("/admin");

  const params = await searchParams;
  const estadoFiltro = params.estado ?? "todas";
  const tipoFiltro = params.tipo ?? "todas";

  const supabase = await createClient();
  const { data: solicitudes } = await supabase.rpc("sir_admin_listar_solicitudes");

  const solicitudesArray = (solicitudes as SolicitudAcceso[]) ?? [];

  return <SolicitudesAccesoClient solicitudes={solicitudesArray} estadoFiltroInicial={params.estado} tipoFiltroInicial={params.tipo} />;
}