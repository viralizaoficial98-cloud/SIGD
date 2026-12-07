/* Circuitos documentais de referência (dados fictícios, deterministas).

   A. Circuito completo em curso: Secretariado → Chefe de Departamento → Administrador → PCA
      (a aguardar aprovação e assinatura do PCA; após a decisão, o Secretariado formaliza e expede).
   B. Circuito completo concluído: entrada registada → departamento → administração → PCA
      (assinado) → despacho formalizado → saída expedida em resposta.
   C. Pedido de esclarecimento em curso: o PCA pediu esclarecimento ao Chefe de Finanças.
   D. Despacho do PCA a aguardar formalização pelo Secretário autorizado.
   E. Circuitos departamentais que não chegam ao PCA:
      E1 funcionário → chefe (aprovação pendente), E2 chefe → administradora (assinado),
      E3 técnica → chefe → parecer jurídico (pendente). */
import { FIN_TECH_EMPLOYEE_ID } from "@/config/roles";
import { buildSignatureFlow } from "@/mocks/signatures/flows";
import type {
  Approval, Attachment, CallRecord, ChatMessage, ClarificationRequest, Conversation, Dispatch, Document, DocumentStatus, DocumentTypeId, Employee,
  HistoryEntry, InboxItem, OrganizationalUnit, Priority, Registry, UserSignature,
} from "@/types";

const DAY = 86_400_000;

export interface FlowContext {
  now: Date;
  year: number;
  employees: Employee[];
  units: OrganizationalUnit[];
  documents: Document[];
  approvals: Approval[];
  inbox: InboxItem[];
  registries: Registry[];
  dispatches: Dispatch[];
  clarifications: ClarificationRequest[];
  conversations: Conversation[];
  messages: ChatMessage[];
  calls: CallRecord[];
  profileSignatures: Record<string, UserSignature>;
  nextRef: (prefix: string, yr?: number, start?: number) => string;
}

export function seedFlows(c: FlowContext) {
  const { now, year } = c;
  const emp = new Map(c.employees.map((e) => [e.id, e]));
  const unit = new Map(c.units.map((u) => [u.id, u]));
  const ago = (days: number, hour = 10, minute = 0) => {
    const d = new Date(now.getTime() - days * DAY);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  const after = (isoDate: string, hours: number) => new Date(new Date(isoDate).getTime() + hours * 3_600_000).toISOString();
  let hid = 0;
  const h = (at: string, actorId: string, kind: HistoryEntry["kind"], action: string, description: string): HistoryEntry => ({ id: `hf-${++hid}`, at, actorId, kind, action, description });
  let aid = 0;
  const file = (name: string, by: string, at: string, kind: Attachment["kind"] = "pdf"): Attachment => ({ id: `att-f-${++aid}`, name: `${name}.${kind}`, size: (180 + aid * 37) * 1024, kind, uploadedAt: at, uploadedById: by });
  let iid = 0;
  const inbox = (it: Omit<InboxItem, "id">) => {
    c.inbox.unshift({ ...it, id: `inb-f-${++iid}` });
  };
  const refCode = (unitId: string) => unit.get(unitId)?.code ?? "ALFA5";

  const doc = (o: {
    id: string; unitId: string; typeId: DocumentTypeId; category: string; title: string; subject: string; authorId: string; responsibleId: string; recipient: string;
    createdAt: string; status: DocumentStatus; priority: Priority; confidentiality: Document["confidentiality"]; deadline: string | null; content: string; history: HistoryEntry[];
    attachments?: Attachment[]; registryId?: string | null; relatedIds?: string[]; opinions?: Document["opinions"];
  }): Document => {
    const prefix = `${refCode(o.unitId)}/${o.typeId === "proposta" ? "PROP" : o.typeId === "memorando" ? "MEM" : o.typeId === "relatorio" || o.typeId === "relatorio_operacional" ? "REL" : o.typeId === "oficio" ? "OF" : "DOC"}`;
    const d: Document = {
      id: o.id, reference: c.nextRef(prefix, year, 400), title: o.title, subject: o.subject, description: o.subject, typeId: o.typeId, category: o.category,
      keywords: [], unitId: o.unitId, sectionId: null, authorId: o.authorId, responsibleId: o.responsibleId, recipient: o.recipient,
      createdAt: o.createdAt, updatedAt: o.history[o.history.length - 1].at, deadline: o.deadline, status: o.status, priority: o.priority, confidentiality: o.confidentiality,
      processId: null, registryId: o.registryId ?? null, content: o.content, fileKind: "docx", pages: 2, attachments: o.attachments ?? [],
      versions: [{ id: `v-${o.id}`, version: "1.0", authorId: o.authorId, createdAt: o.createdAt, description: "Criação do documento", status: o.status, content: o.content, attachmentIds: (o.attachments ?? []).map((a) => a.id) }],
      history: o.history, opinions: o.opinions ?? [], comments: [], signatures: [], relatedIds: o.relatedIds ?? [], favoriteOf: [],
      locked: false, archivedAt: null, retentionYears: 10, isDemo: true,
    };
    c.documents.push(d);
    return d;
  };

  const registry = (o: {
    id: string; nature: Registry["nature"]; subject: string; summary: string; entity: string; registeredAt: string; unitId: string | null; responsibleId: string | null;
    status: Registry["status"]; receiptConfirmed: boolean; forwardedAt: string | null; history: HistoryEntry[]; deadline: string | null; replyToId?: string | null; priority: Priority;
    externalReference?: string | null;
  }) => {
    const direction = o.nature === "protocolo_entrada" || o.nature === "correspondencia_recebida" ? "entrada" : "saida";
    const code = { protocolo_entrada: "SEC/PE", protocolo_saida: "SEC/PS", correspondencia_recebida: "COR/ENT", correspondencia_expedida: "COR/SAI" }[o.nature];
    const dep = o.unitId ? unit.get(o.unitId) : undefined;
    const mainFile = file(direction === "entrada" ? "Digitalizacao" : "Oficio_expedido", "emp-sec", o.registeredAt);
    const r: Registry = {
      id: o.id, protocolNumber: "" /* atribuído na numeração cronológica */, reference: c.nextRef(code, year, 300), nature: o.nature, direction,
      subject: o.subject, summary: o.summary, sender: direction === "entrada" ? o.entity : `ALFA 5, S.A. — ${dep?.name ?? "Secretariado"}`, recipient: direction === "entrada" ? (dep?.name ?? "Secretariado") : o.entity,
      entity: o.entity, typeId: "oficio", externalReference: o.externalReference ?? null, documentDate: after(o.registeredAt, -20), registeredAt: o.registeredAt, registeredById: "emp-sec",
      channel: "Correio físico", priority: o.priority, confidentiality: 2, unitId: o.unitId, responsibleId: o.responsibleId, deadline: o.deadline, notes: "", mainFile, attachments: [],
      status: o.status, receiptConfirmed: o.receiptConfirmed, forwardedAt: o.forwardedAt, documentId: `doc-${o.id}`, processId: null, replyToId: o.replyToId ?? null, pages: 2,
      validationCode: `AS-${o.id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-6)}`, history: o.history,
    };
    const docStatus: DocumentStatus = o.status === "pendente_encaminhamento" || o.status === "registado" ? "registado" : o.status === "em_tratamento" || o.status === "aguarda_resposta" ? "em_analise" : o.status === "arquivado" ? "arquivado" : "concluido";
    const d = doc({
      id: `doc-${o.id}`, unitId: o.unitId ?? "sec", typeId: "oficio", category: "Protocolo e Correspondências", title: o.subject, subject: o.subject, authorId: "emp-sec",
      responsibleId: o.responsibleId ?? "emp-sec", recipient: r.recipient, createdAt: o.registeredAt, status: docStatus, priority: o.priority, confidentiality: 2, deadline: o.deadline,
      content: `<p><strong>Remetente:</strong> ${r.sender}</p><p><strong>Destinatário:</strong> ${r.recipient}</p><p><strong>Assunto:</strong> ${o.subject}</p><hr/><p>${o.summary}</p>`,
      history: o.history.map((x) => ({ ...x, id: `${x.id}-d` })), attachments: [mainFile], registryId: o.id,
    });
    d.reference = r.reference;
    d.locked = ["concluido", "arquivado"].includes(docStatus);
    c.registries.push(r);
    return { r, d };
  };

  /* ------------------------------------------------------------------ A */
  const aReg = ago(6, 9, 20);
  const A = registry({
    id: "cor-fluxo-a", nature: "correspondencia_recebida", subject: "Pedido de reforço do dispositivo de segurança na Concessão Mineira Norte",
    summary: "O cliente solicita o reforço do efectivo e da vigilância nocturna na Concessão Mineira Norte, a partir do próximo mês.", entity: "Grupo Mineiro Kwanza Norte",
    registeredAt: aReg, unitId: "ops", responsibleId: "emp-ops", status: "em_tratamento", receiptConfirmed: true, forwardedAt: after(aReg, 1), deadline: ago(-6, 17), priority: "alta",
    externalReference: "GMKN/412/" + year,
    history: [
      h(aReg, "emp-sec", "registo", "Registo efectuado", "Recebido por correio físico e digitalizado."),
      h(after(aReg, 1), "emp-sec", "encaminhamento", "Encaminhado", "Para Chefe do Departamento Operativo — Departamento Operativo"),
      h(after(aReg, 3), "emp-ops", "consulta", "Recepção confirmada", "Recepção confirmada pelo responsável."),
      h(ago(4, 15), "emp-ops", "encaminhamento", "Proposta elaborada", "Elaborada proposta de resposta e submetida à Administração da Área Operativa."),
    ],
  });
  const aProp = doc({
    id: "doc-fluxo-a", unitId: "ops", typeId: "proposta", category: "Operacional", title: "Proposta de reforço do dispositivo de segurança — Concessão Mineira Norte",
    subject: "Resposta ao pedido do Grupo Mineiro Kwanza Norte", authorId: "emp-ops", responsibleId: "emp-pca", recipient: "Presidência do Conselho de Administração",
    createdAt: ago(4, 11), status: "a_aguardar_aprovacao", priority: "alta", confidentiality: 2, deadline: ago(-2, 17), relatedIds: [A.d.id],
    content: "<p>Em resposta ao ofício do Grupo Mineiro Kwanza Norte, propõe-se o reforço do dispositivo com <strong>12 vigilantes</strong> adicionais e duas rondas nocturnas motorizadas.</p><p>O custo mensal estimado é de 18 500 000 Kz (valor fictício), coberto pela revisão do contrato em vigor.</p><p>Submete-se à consideração superior.</p>",
    attachments: [file("Mapa_de_efectivos_proposto", "emp-ops", ago(4, 11), "xlsx")],
    opinions: [{ id: "op-fluxo-a", authorId: "emp-adm-ao", unitId: "ao", createdAt: ago(2, 16), verdict: "favoravel_condicionado", text: "Parecer favorável, condicionado à confirmação da revisão contratual pelo Departamento Comercial." }],
    history: [
      h(ago(4, 11), "emp-ops", "criacao", "Documento criado", "Elaborado pelo Chefe do Departamento Operativo em resposta à correspondência registada."),
      h(ago(4, 15), "emp-ops", "encaminhamento", "Encaminhado", `Para ${emp.get("emp-adm-ao")?.name} — parecer da Administração`),
      h(ago(2, 16), "emp-adm-ao", "parecer", "Parecer emitido", "Favorável condicionado."),
      h(ago(2, 16, 30), "emp-adm-ao", "encaminhamento", "Aprovação solicitada", `Submetido a aprovação de ${emp.get("emp-pca")?.name}`),
    ],
  });
  buildSignatureFlow(aProp, [{ signerId: "emp-ops", label: "Elaborado por", signedDaysAgo: 4 }, { signerId: "emp-adm-ao", label: "Verificado por", signedDaysAgo: 2 }, { signerId: "emp-pca", label: "Autorizado por" }], emp, now, c.profileSignatures);
  c.approvals.push({ id: "ap-fluxo-a", documentId: aProp.id, processId: null, requestedById: "emp-adm-ao", approverId: "emp-pca", requestedAt: ago(2, 16, 30), dueAt: ago(-2, 17), status: "pendente", decidedAt: null, comment: "Parecer favorável condicionado. Submeto à decisão do Presidente.", forwardedToId: null });
  inbox({ recipientId: "emp-pca", senderId: "emp-adm-ao", entityType: "documento", entityId: aProp.id, kind: "aprovacao", receivedAt: ago(2, 16, 30), deadline: ago(-2, 17), read: false, state: "a_tratar", note: "Proposta do Departamento Operativo com parecer favorável condicionado. Submeto à decisão e assinatura do Presidente." });
  inbox({ recipientId: "emp-ops", senderId: "emp-sec", entityType: "documento", entityId: A.d.id, kind: "encaminhamento", receivedAt: after(aReg, 1), deadline: A.r.deadline, read: true, state: "aguardar_resposta", note: "Correspondência do cliente para tratamento e proposta de resposta." });
  inbox({ recipientId: "emp-adm-ao", senderId: "emp-ops", entityType: "documento", entityId: aProp.id, kind: "parecer", receivedAt: ago(4, 15), deadline: null, read: true, state: "concluido", note: "Para parecer e envio à Presidência." });

  /* ------------------------------------------------------------------ B */
  const bReg = ago(26, 9, 45);
  const B = registry({
    id: "cor-fluxo-b", nature: "correspondencia_recebida", subject: "Pedido de comprovativo de regularidade contributiva", entity: "Entidade Reguladora Fictícia do Sector de Segurança",
    summary: "A entidade reguladora solicita o envio do comprovativo de regularidade contributiva e do mapa de efectivos.", registeredAt: bReg, unitId: "fin", responsibleId: "emp-fin",
    status: "respondido", receiptConfirmed: true, forwardedAt: after(bReg, 2), deadline: ago(12, 17), priority: "normal", externalReference: "ERF/88/" + year,
    history: [
      h(bReg, "emp-sec", "registo", "Registo efectuado", "Recebido por correio físico e digitalizado."),
      h(after(bReg, 2), "emp-sec", "encaminhamento", "Encaminhado", "Para Chefe de Departamento — Contabilidade e Finanças"),
      h(after(bReg, 4), "emp-fin", "consulta", "Recepção confirmada", "Recepção confirmada pelo responsável."),
      h(ago(17, 15), "emp-sec", "conclusao", "Respondido", "Resposta expedida pelo Secretariado após assinatura do Presidente."),
    ],
  });
  const bResp = doc({
    id: "doc-fluxo-b", unitId: "fin", typeId: "oficio", category: "Financeiro", title: "Ofício de resposta — regularidade contributiva", subject: "Resposta à Entidade Reguladora",
    authorId: "emp-fin", responsibleId: "emp-sec", recipient: "Entidade Reguladora Fictícia do Sector de Segurança", createdAt: ago(23, 10), status: "assinado", priority: "normal",
    confidentiality: 2, deadline: ago(12, 17), relatedIds: [B.d.id],
    content: "<p>Em resposta ao ofício em referência, remetemos o comprovativo de regularidade contributiva e o mapa de efectivos actualizado.</p><p>Com os melhores cumprimentos.</p>",
    attachments: [file("Comprovativo_regularidade", "emp-fin", ago(23, 10))],
    history: [
      h(ago(23, 10), "emp-fin", "criacao", "Documento criado", "Elaborado pelo Chefe de Departamento de Contabilidade e Finanças."),
      h(ago(22, 11), "emp-fin", "encaminhamento", "Aprovação solicitada", `Submetido a ${emp.get("emp-adm-af")?.name}`),
      h(ago(21, 15), "emp-adm-af", "aprovacao", "Verificado", "Verificado pela Administração de Administração e Finanças e submetido ao Presidente."),
      h(ago(19, 10), "emp-pca", "aprovacao", "Aprovado", "Aprovado e assinado pelo Presidente."),
      h(ago(18, 12), "emp-sec", "despacho", "Despacho formalizado", "Despacho do Presidente formalizado pelo Secretariado."),
      h(ago(17, 15), "emp-sec", "conclusao", "Expedido", "Ofício expedido por correio físico."),
    ],
  });
  buildSignatureFlow(bResp, [{ signerId: "emp-fin", label: "Elaborado por", signedDaysAgo: 22 }, { signerId: "emp-adm-af", label: "Verificado por", signedDaysAgo: 21 }, { signerId: "emp-pca", label: "Autorizado por", signedDaysAgo: 19 }], emp, now, c.profileSignatures);
  bResp.locked = true;
  c.approvals.push({ id: "ap-fluxo-b", documentId: bResp.id, processId: null, requestedById: "emp-adm-af", approverId: "emp-pca", requestedAt: ago(21, 15), dueAt: ago(19, 17), status: "aprovado", decidedAt: ago(19, 10), comment: "Aprovado.", forwardedToId: null });
  c.dispatches.unshift({ id: "desp-fluxo-b", reference: c.nextRef("PCA/DESP", year, 21), documentId: bResp.id, processId: null, text: "Autorizo. Ao Secretariado para formalizar e expedir a resposta.", decision: "autorizado", authorId: "emp-pca", position: emp.get("emp-pca")!.position, recipientId: "emp-fin", date: ago(19, 10, 30), formalizedAt: ago(18, 12), formalizedById: "emp-sec" });
  const bOutAt = ago(17, 15);
  const BOut = registry({
    id: "cor-fluxo-b-saida", nature: "correspondencia_expedida", subject: "Resposta — comprovativo de regularidade contributiva", entity: "Entidade Reguladora Fictícia do Sector de Segurança",
    summary: "Ofício de resposta assinado pelo Presidente, com comprovativo de regularidade contributiva.", registeredAt: bOutAt, unitId: "fin", responsibleId: "emp-fin",
    status: "expedido", receiptConfirmed: true, forwardedAt: null, deadline: null, replyToId: B.r.id, priority: "normal",
    history: [h(bOutAt, "emp-sec", "registo", "Registo efectuado", `Saída registada em resposta a ${B.r.reference}.`), h(after(bOutAt, 2), "emp-sec", "conclusao", "Expedido", "Expedido por correio físico.")],
  });
  BOut.d.relatedIds = [bResp.id, B.d.id];

  /* ------------------------------------------------------------------ C */
  const cDoc = doc({
    id: "doc-fluxo-c", unitId: "fin", typeId: "memorando", category: "Financeiro", title: "Pedido de reforço orçamental para manutenção da frota", subject: "Reforço orçamental — manutenção de viaturas",
    authorId: "emp-fin", responsibleId: "emp-pca", recipient: "Presidência do Conselho de Administração", createdAt: ago(5, 9), status: "aguarda_esclarecimento", priority: "urgente",
    confidentiality: 3, deadline: ago(-3, 17),
    content: "<p>Solicita-se o reforço da rubrica de manutenção de viaturas em 9 200 000 Kz (valor fictício), para fazer face às reparações extraordinárias do trimestre.</p>",
    attachments: [file("Mapa_de_reparacoes", "emp-fin", ago(5, 9), "xlsx")],
    history: [
      h(ago(5, 9), "emp-fin", "criacao", "Documento criado", "Elaborado pelo Chefe de Departamento de Contabilidade e Finanças."),
      h(ago(4, 14), "emp-adm-af", "encaminhamento", "Aprovação solicitada", `Verificado e submetido a ${emp.get("emp-pca")?.name}`),
      h(ago(1, 11), "emp-pca", "esclarecimento", "Esclarecimento solicitado", `Pedido a ${emp.get("emp-fin")?.name}: indicar a origem da verba e o impacto no orçamento anual.`),
    ],
  });
  c.approvals.push({ id: "ap-fluxo-c", documentId: cDoc.id, processId: null, requestedById: "emp-adm-af", approverId: "emp-pca", requestedAt: ago(4, 14), dueAt: ago(-1, 17), status: "pendente", decidedAt: null, comment: "Verificado. Submeto à decisão.", forwardedToId: null });
  c.clarifications.push({ id: "esc-fluxo-c", documentId: cDoc.id, processId: null, requestedById: "emp-pca", responsibleId: "emp-fin", question: "Indique a origem da verba proposta e o impacto no orçamento anual da Direcção Financeira.", deadline: ago(-1, 17), createdAt: ago(1, 11), status: "pendente", answer: null, answeredAt: null, previousStatus: "a_aguardar_aprovacao" });
  inbox({ recipientId: "emp-fin", senderId: "emp-pca", entityType: "documento", entityId: cDoc.id, kind: "esclarecimento", receivedAt: ago(1, 11), deadline: ago(-1, 17), read: false, state: "a_tratar", note: "Indique a origem da verba proposta e o impacto no orçamento anual da Direcção Financeira." });
  inbox({ recipientId: "emp-pca", senderId: "emp-adm-af", entityType: "documento", entityId: cDoc.id, kind: "aprovacao", receivedAt: ago(4, 14), deadline: ago(-1, 17), read: true, state: "aguardar_resposta", note: "Verificado. Submeto à decisão." });

  /* ------------------------------------------------------------------ D */
  const dDoc = doc({
    id: "doc-fluxo-d", unitId: "cenf", typeId: "relatorio", category: "Formação", title: "Calendário de acções de formação contínua — 1.º trimestre", subject: "Formação contínua de vigilantes",
    authorId: "emp-cenf", responsibleId: "emp-sec", recipient: "Presidência do Conselho de Administração", createdAt: ago(7, 10), status: "aprovado", priority: "normal", confidentiality: 1, deadline: ago(-5, 17),
    content: "<p>Apresenta-se o calendário de acções de formação contínua para o 1.º trimestre, com 6 turmas e 140 formandos previstos (dados fictícios).</p>",
    history: [
      h(ago(7, 10), "emp-cenf", "criacao", "Documento criado", "Elaborado pelo Director do CENFORSEG."),
      h(ago(5, 9), "emp-adm-ao", "encaminhamento", "Aprovação solicitada", `Submetido a ${emp.get("emp-pca")?.name}`),
      h(ago(1, 9), "emp-pca", "aprovacao", "Aprovado", "Aprovado pelo Presidente."),
      h(ago(1, 9, 20), "emp-pca", "despacho", "Despacho emitido", "Autorizo. Ao Secretariado para formalizar e comunicar ao CENFORSEG."),
    ],
  });
  c.approvals.push({ id: "ap-fluxo-d", documentId: dDoc.id, processId: null, requestedById: "emp-adm-ao", approverId: "emp-pca", requestedAt: ago(5, 9), dueAt: ago(1, 17), status: "aprovado", decidedAt: ago(1, 9), comment: "", forwardedToId: null });
  c.dispatches.unshift({ id: "desp-fluxo-d", reference: c.nextRef("PCA/DESP", year, 21), documentId: dDoc.id, processId: null, text: "Autorizo. Ao Secretariado para formalizar e comunicar ao CENFORSEG.", decision: "autorizado", authorId: "emp-pca", position: emp.get("emp-pca")!.position, recipientId: "emp-cenf", date: ago(1, 9, 20), formalizedAt: null, formalizedById: null });
  inbox({ recipientId: "emp-sec", senderId: "emp-pca", entityType: "documento", entityId: dDoc.id, kind: "despacho", receivedAt: ago(1, 9, 20), deadline: null, read: false, state: "a_tratar", note: "Formalizar o despacho do Presidente e comunicar ao CENFORSEG." });

  /* ------------------------------------------------------------------ E */
  const e1 = doc({
    id: "doc-circuito-ops", unitId: "min", typeId: "relatorio_operacional", category: "Operacional", title: "Relatório de ronda nocturna — Concessão Mineira Norte", subject: "Ronda nocturna",
    authorId: "emp-min-tec", responsibleId: "emp-ops", recipient: "Departamento Operativo", createdAt: ago(1, 8, 30), status: "a_aguardar_aprovacao", priority: "normal", confidentiality: 2, deadline: ago(-2, 17),
    content: "<p>Ronda nocturna efectuada sem ocorrências relevantes. Registada a necessidade de substituição de duas lanternas.</p>",
    history: [h(ago(1, 8, 30), "emp-min-tec", "criacao", "Documento criado", "Elaborado pelo Técnico Operativo."), h(ago(1, 9), "emp-min-tec", "encaminhamento", "Aprovação solicitada", `Submetido a ${emp.get("emp-ops")?.name}`)],
  });
  c.approvals.push({ id: "ap-circuito-ops", documentId: e1.id, processId: null, requestedById: "emp-min-tec", approverId: "emp-ops", requestedAt: ago(1, 9), dueAt: ago(-2, 17), status: "pendente", decidedAt: null, comment: "Para validação do Chefe de Departamento.", forwardedToId: null });
  inbox({ recipientId: "emp-ops", senderId: "emp-min-tec", entityType: "documento", entityId: e1.id, kind: "aprovacao", receivedAt: ago(1, 9), deadline: ago(-2, 17), read: false, state: "a_tratar", note: "Para validação do Chefe de Departamento." });

  const e2 = doc({
    id: "doc-circuito-rh", unitId: "rh", typeId: "memorando", category: "Recursos Humanos", title: "Plano de acolhimento de novos colaboradores", subject: "Acolhimento e integração",
    authorId: "emp-rh", responsibleId: "emp-rh", recipient: "Administração e Finanças", createdAt: ago(9, 10), status: "assinado", priority: "normal", confidentiality: 1, deadline: null,
    content: "<p>Define as etapas de acolhimento e integração dos novos colaboradores, incluindo formação inicial e apresentação às chefias.</p>",
    history: [h(ago(9, 10), "emp-rh", "criacao", "Documento criado", "Elaborado pela Chefe de Recursos Humanos."), h(ago(8, 9), "emp-rh", "encaminhamento", "Aprovação solicitada", `Submetido a ${emp.get("emp-adm-af")?.name}`), h(ago(6, 15), "emp-adm-af", "aprovacao", "Aprovado", "Aprovado e assinado pela Administração. Circuito concluído sem intervenção do PCA.")],
  });
  buildSignatureFlow(e2, [{ signerId: "emp-rh", label: "Elaborado por", signedDaysAgo: 8 }, { signerId: "emp-adm-af", label: "Aprovado por", signedDaysAgo: 6 }], emp, now, c.profileSignatures);
  e2.locked = true;
  c.approvals.push({ id: "ap-circuito-rh", documentId: e2.id, processId: null, requestedById: "emp-rh", approverId: "emp-adm-af", requestedAt: ago(8, 9), dueAt: ago(5, 17), status: "aprovado", decidedAt: ago(6, 15), comment: "Aprovado.", forwardedToId: null });

  const e3 = doc({
    id: "doc-circuito-com", unitId: "mkt", typeId: "proposta", category: "Comercial", title: "Proposta de serviços de vigilância — Centro Logístico Exemplo", subject: "Proposta comercial",
    authorId: "emp-mkt-tec", responsibleId: "emp-jur", recipient: "Centro Logístico Exemplo", createdAt: ago(3, 10), status: "a_aguardar_parecer", priority: "alta", confidentiality: 2, deadline: ago(-4, 17),
    content: "<p>Proposta de prestação de serviços de vigilância 24 horas, com 8 vigilantes e supervisão móvel (valores fictícios).</p>",
    history: [h(ago(3, 10), "emp-mkt-tec", "criacao", "Documento criado", "Elaborado pela Técnica de Marketing e Vendas."), h(ago(2, 11), "emp-com", "encaminhamento", "Parecer solicitado", `Pedido de parecer a ${emp.get("emp-jur")?.name}`)],
  });
  inbox({ recipientId: "emp-jur", senderId: "emp-com", entityType: "documento", entityId: e3.id, kind: "parecer", receivedAt: ago(2, 11), deadline: ago(-1, 17), read: false, state: "a_tratar", note: "Parecer sobre as cláusulas de responsabilidade antes do envio ao cliente." });
  inbox({ recipientId: "emp-mkt-tec", senderId: "emp-com", entityType: "documento", entityId: e3.id, kind: "conhecimento", receivedAt: ago(2, 11), deadline: null, read: true, state: "aguardar_resposta", note: "Enviada para parecer jurídico." });

  /* E4 — circuito do Departamento de Contabilidade e Finanças: funcionário → chefe de departamento. */
  const finTech = emp.get(FIN_TECH_EMPLOYEE_ID);
  if (finTech) {
    const e4 = doc({
      id: "doc-circuito-fin", unitId: "fin", typeId: "relatorio", category: "Financeiro", title: "Relatório de reconciliação bancária — Novembro", subject: "Reconciliação bancária mensal",
      authorId: finTech.id, responsibleId: "emp-fin", recipient: "Departamento de Contabilidade e Finanças", createdAt: ago(2, 9), status: "a_aguardar_aprovacao", priority: "normal", confidentiality: 2, deadline: ago(-3, 17),
      content: "<p>Reconciliação das contas bancárias de Novembro (valores fictícios). Identificadas duas diferenças de data de valor, já regularizadas.</p>",
      history: [h(ago(2, 9), finTech.id, "criacao", "Documento criado", `Elaborado por ${finTech.name}, ${finTech.position}.`), h(ago(2, 10), finTech.id, "encaminhamento", "Aprovação solicitada", `Submetido a ${emp.get("emp-fin")?.name}`)],
    });
    c.approvals.push({ id: "ap-circuito-fin", documentId: e4.id, processId: null, requestedById: finTech.id, approverId: "emp-fin", requestedAt: ago(2, 10), dueAt: ago(-3, 17), status: "pendente", decidedAt: null, comment: "Para análise e validação do Chefe de Departamento.", forwardedToId: null });
    inbox({ recipientId: "emp-fin", senderId: finTech.id, entityType: "documento", entityId: e4.id, kind: "aprovacao", receivedAt: ago(2, 10), deadline: ago(-3, 17), read: false, state: "a_tratar", note: "Para análise e validação do Chefe de Departamento." });
  }

  // Despachos da Presidência existentes ficam formalizados pelo Secretariado.
  c.dispatches.forEach((d) => {
    if (d.authorId === "emp-pca" && d.formalizedAt === undefined) { d.formalizedAt = after(d.date, 3); d.formalizedById = "emp-sec"; }
  });

  /* ---------------------------------------------------- Mensagens e chamadas */
  let mid = 0;
  const conv = (id: string, a: string, b: string, documentId: string | null, created: string) => {
    c.conversations.push({ id, participantIds: [a, b], documentId, processId: null, createdAt: created, updatedAt: created });
    if (documentId) {
      const d = c.documents.find((x) => x.id === documentId);
      c.messages.push({ id: `msg-f-${++mid}`, conversationId: id, senderId: a, text: `Conversa sobre ${d?.reference ?? "documento"} — ${d?.title ?? ""}`, sentAt: created, readBy: { [a]: created, [b]: created }, replyToId: null, attachments: [], documentId, kind: "sistema" });
    }
  };
  const msg = (convId: string, from: string, text: string, at: string, readByOther: boolean, documentId: string | null = null) => {
    const cv = c.conversations.find((x) => x.id === convId)!;
    const other = cv.participantIds.find((p) => p !== from)!;
    c.messages.push({ id: `msg-f-${++mid}`, conversationId: convId, senderId: from, text, sentAt: at, readBy: readByOther ? { [from]: at, [other]: after(at, 0.2) } : { [from]: at }, replyToId: null, attachments: [], documentId, kind: "texto" });
    cv.updatedAt = at;
  };
  const call = (id: string, convId: string, caller: string, callee: string, mode: CallRecord["mode"], startedAt: string, status: CallRecord["status"], durationSec: number) => {
    c.calls.push({ id, conversationId: convId, callerId: caller, calleeId: callee, mode, startedAt, endedAt: status === "atendida" ? after(startedAt, durationSec / 3600) : startedAt, status, durationSec });
    const label = status === "atendida" ? `Chamada de ${mode === "video" ? "vídeo" : "voz"} · ${Math.floor(durationSec / 60)} min ${durationSec % 60} s` : status === "perdida" ? "Chamada não atendida" : "Chamada recusada";
    c.messages.push({ id: `msg-f-${++mid}`, conversationId: convId, senderId: caller, text: label, sentAt: startedAt, readBy: { [caller]: startedAt, [callee]: startedAt }, replyToId: null, attachments: [], documentId: null, kind: "chamada" });
  };

  conv("conv-pca-ao", "emp-adm-ao", "emp-pca", aProp.id, ago(2, 16, 40));
  msg("conv-pca-ao", "emp-adm-ao", "Presidente, submeti a proposta do Departamento Operativo sobre a Concessão Mineira Norte. A autoria é do Chefe do Departamento Operativo; eu emiti parecer e encaminhei.", ago(2, 16, 45), true);
  call("call-f-1", "conv-pca-ao", "emp-pca", "emp-adm-ao", "voz", ago(1, 17, 10), "atendida", 252);
  msg("conv-pca-ao", "emp-adm-ao", "Conforme falámos, a revisão contratual já foi pedida ao Comercial. Fico a aguardar a sua decisão.", ago(0, 9, 5), false);
  msg("conv-pca-ao", "emp-adm-ao", "O mapa de efectivos proposto está em anexo ao documento.", ago(0, 9, 7), false, aProp.id);

  conv("conv-pca-sec", "emp-sec", "emp-pca", dDoc.id, ago(1, 9, 30));
  msg("conv-pca-sec", "emp-sec", "Presidente, recebi o despacho sobre o calendário de formação do CENFORSEG. Será formalizado e comunicado hoje.", ago(0, 8, 40), false);

  conv("conv-sec-ops", "emp-sec", "emp-ops", A.d.id, after(aReg, 1.2));
  msg("conv-sec-ops", "emp-sec", "Encaminhei-lhe o ofício do Grupo Mineiro Kwanza Norte. O prazo de resposta indicado pelo cliente é curto.", after(aReg, 1.3), true);
  msg("conv-sec-ops", "emp-ops", "Recebido, obrigado. Vou preparar a proposta e submetê-la à Administração.", after(aReg, 3.1), true);
  call("call-f-2", "conv-sec-ops", "emp-sec", "emp-ops", "voz", ago(3, 11, 20), "perdida", 0);

  conv("conv-ops-min", "emp-min-tec", "emp-ops", e1.id, ago(1, 9, 5));
  msg("conv-ops-min", "emp-min-tec", "Chefe, submeti o relatório da ronda nocturna para validação.", ago(1, 9, 6), false);

  conv("conv-rh-af", "emp-rh", "emp-adm-af", null, ago(10, 9));
  msg("conv-rh-af", "emp-adm-af", "Bom dia. Pode enviar-me o plano de acolhimento até sexta-feira?", ago(10, 9, 5), true);
  msg("conv-rh-af", "emp-rh", "Bom dia. Submeto ainda hoje para aprovação.", ago(10, 9, 20), true);
  call("call-f-3", "conv-rh-af", "emp-rh", "emp-adm-af", "video", ago(7, 15), "recusada", 0);
  msg("conv-rh-af", "emp-adm-af", "Estava em reunião. Já aprovei e assinei o plano.", ago(6, 15, 10), false);

  conv("conv-fin-pca", "emp-pca", "emp-fin", cDoc.id, ago(1, 11, 5));
  msg("conv-fin-pca", "emp-pca", "Solicitei formalmente um esclarecimento sobre a origem da verba. Responda no próprio documento, por favor.", ago(1, 11, 6), false);
}
