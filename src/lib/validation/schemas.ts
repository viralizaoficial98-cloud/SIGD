/* Validações centralizadas (Zod) partilhadas pelos formulários. */
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Indique o e-mail.").email("E-mail inválido."),
  password: z.string().min(1, "Indique a palavra-passe."),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const documentGeneralSchema = z.object({
  typeId: z.string().min(1, "Seleccione o tipo de documento."),
  title: z.string().min(5, "O título deve ter pelo menos 5 caracteres.").max(160, "Máximo de 160 caracteres."),
  subject: z.string().min(3, "Indique o assunto."),
  description: z.string().max(600, "Máximo de 600 caracteres.").optional().default(""),
  unitId: z.string().min(1, "Seleccione o departamento de origem."),
  recipient: z.string().min(2, "Indique o destinatário."),
  category: z.string().min(1, "Seleccione a categoria."),
  keywords: z.string().optional().default(""),
});

export const documentClassificationSchema = z.object({
  priority: z.enum(["baixa", "normal", "alta", "urgente"]),
  confidentiality: z.coerce.number().int().min(1).max(5),
  deadline: z.string().optional().default(""),
  responsibleId: z.string().min(1, "Seleccione o responsável."),
  processId: z.string().optional().default(""),
});

export const processSchema = z.object({
  workflowId: z.string().min(1, "Seleccione o circuito."),
  subject: z.string().min(5, "O assunto deve ter pelo menos 5 caracteres."),
  originUnitId: z.string().min(1, "Seleccione a unidade de origem."),
  priority: z.enum(["baixa", "normal", "alta", "urgente"]),
  confidentiality: z.coerce.number().int().min(1).max(5),
  deadline: z.string().optional().default(""),
  estimatedValue: z.string().optional().default(""),
  note: z.string().optional().default(""),
});

export const correspondenceSchema = z.object({
  sender: z.string().min(2, "Indique o remetente."),
  recipient: z.string().min(2, "Indique o destinatário."),
  subject: z.string().min(5, "Indique o assunto (mínimo 5 caracteres)."),
  summary: z.string().optional().default(""),
  classification: z.string().min(1),
  priority: z.enum(["baixa", "normal", "alta", "urgente"]),
  confidentiality: z.coerce.number().int().min(1).max(5),
  unitId: z.string().min(1, "Seleccione a unidade de destino."),
  responsibleId: z.string().optional().default(""),
  responseDeadline: z.string().optional().default(""),
  channel: z.enum(["Correio físico", "E-mail institucional", "Entrega em mão", "Plataforma interna"]),
});

export const unitSchema = z.object({
  name: z.string().min(3, "Indique o nome."),
  shortName: z.string().min(2, "Indique o nome abreviado."),
  code: z.string().min(2, "Indique o código.").max(6, "Máximo de 6 caracteres.").regex(/^[A-Z0-9]+$/, "Apenas maiúsculas e algarismos."),
  kind: z.enum(["departamento", "seccao", "gabinete", "orgao", "administracao"]),
  parentId: z.string().min(1, "Seleccione a unidade superior."),
  headId: z.string().optional().default(""),
  description: z.string().optional().default(""),
});

export const employeeSchema = z.object({
  name: z.string().min(5, "Indique o nome completo (fictício)."),
  position: z.string().min(3, "Indique o cargo."),
  unitId: z.string().min(1, "Seleccione a unidade."),
  roleId: z.string().min(1),
  supervisorId: z.string().optional().default(""),
  email: z.string().email("E-mail inválido."),
});

export const contractSchema = z.object({
  entity: z.string().min(3, "Indique a entidade."),
  object: z.string().min(5, "Indique o objecto."),
  type: z.string().min(1),
  unitId: z.string().min(1, "Seleccione o departamento."),
  startDate: z.string().min(1, "Indique a data de início."),
  endDate: z.string().min(1, "Indique a data de término."),
  value: z.string().optional().default("0"),
  responsibleId: z.string().min(1, "Seleccione o responsável."),
  confidentiality: z.coerce.number().int().min(1).max(5),
}).refine((v) => v.endDate > v.startDate, { message: "A data de término deve ser posterior à de início.", path: ["endDate"] });
