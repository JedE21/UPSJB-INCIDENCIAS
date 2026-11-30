"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Animación de aparición suave (Framer Motion).
 * Respeta la preferencia del sistema de reducir movimiento.
 */
export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  // useReducedMotion() devuelve null durante el SSR y true en el cliente con
  // la preferencia activa. Ramificar el JSX por ese valor rompía la hidratación
  // (el servidor pintaba style inline y el cliente no). El árbol debe ser el
  // mismo en ambos lados: la preferencia solo ajusta la duración, que no se
  // serializa en el HTML.
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: reduceMotion ? 0 : 0.5,
        delay: reduceMotion ? 0 : delay,
        ease: "easeOut",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
