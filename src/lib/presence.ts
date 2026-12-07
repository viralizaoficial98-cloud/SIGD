/* Disponibilidade fictícia e determinística dos funcionários (sem serviço de presença real). */
export type Availability = "disponivel" | "ocupado" | "em_reuniao" | "ausente";

export const AVAILABILITY: Record<Availability, { label: string; dot: string }> = {
  disponivel: { label: "Disponível", dot: "bg-success" },
  ocupado: { label: "Ocupado", dot: "bg-danger" },
  em_reuniao: { label: "Em reunião", dot: "bg-warning" },
  ausente: { label: "Ausente", dot: "bg-muted-foreground/60" },
};

/** Varia por funcionário e por hora, para que a disponibilidade pareça natural mas seja estável. */
export function availabilityOf(employeeId: string, now: Date = new Date()): Availability {
  let h = 0;
  for (const c of employeeId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const slot = (h + now.getHours()) % 10;
  return slot < 6 ? "disponivel" : slot < 8 ? "ocupado" : slot < 9 ? "em_reuniao" : "ausente";
}
