/* Protocolo e Correspondências — entidade central única (Registry).
   Apenas o Secretário autorizado regista, altera dados administrativos,
   encaminha, regista a expedição, conclui e arquiva. Os restantes perfis
   consultam e tratam a comunicação através do documento associado. */
import { REGISTRY_NATURE } from "@/config/labels";
import { uid, validationCode } from "@/lib/utils/random";
import { getData, mutate, type DataState } from "@/stores/data-store";
import type { RegisterInput, RegistryAdminPatch, RegistryService } from "@/services/contracts";
import type { Document, Registry, RegistryNature } from "@/types";
import { assertCan, closeInbox, currentActor, employeeName, historyEntry, nextReference, nowIso, PermissionError, pushAudit, pushInbox, pushNotification } from "./effects";

const NATURE_CODE: Record<RegistryNature, string> = { protocolo_entrada: "SEC/PE", protocolo_saida: "SEC/PS", correspondencia_recebida: "COR/ENT", correspondencia_expedida: "COR/SAI" };
const REGISTRAR = ["protocolo.registar", "correspondencias.registar"] as const;
const DENIED = "Operação reservada ao Secretário autorizado.";

function requireReg(d: DataState, id: string): Registry {
  const r = d.registries.find((x) => x.id === id);
  if (!r) throw new Error("Registo inexistente.");
  return r;
}

/** Acrescenta a mesma entrada ao histórico do registo e do documento associado (histórico único da comunicação). */
function log(d: DataState, r: Registry, kind: Registry["history"][number]["kind"], action: string, description: string) {
  const { employee } = currentActor();
  const entry = historyEntry(employee.id, kind, action, description);
  r.history.push(entry);
  const doc = r.documentId ? d.documents.find((x) => x.id === r.documentId) : undefined;
  if (doc) { doc.history.push({ ...entry, id: uid("h") }); doc.updatedAt = entry.at; }
  return doc;
}

export class MockRegistryService implements RegistryService {
  register(input: RegisterInput) {
    const natureInfo = REGISTRY_NATURE[input.nature];
    assertCan(input.nature.startsWith("protocolo") ? "protocolo.registar" : "correspondencias.registar", "O registo oficial é exclusivo do Secretário autorizado.");
    if (input.subject.trim().length < 3) throw new Error("Indique o assunto.");
    const { employee } = currentActor();
    const direction = natureInfo.direction;
    let ids!: { registry: string; document: string };
    mutate((d) => {
      const now = nowIso();
      const id = uid("reg");
      const protocolNumber = nextReference(d, direction === "entrada" ? "PROTO/ENT" : "PROTO/SAI");
      const reference = nextReference(d, NATURE_CODE[input.nature]);
      const forward = direction === "entrada" && input.forward && !!input.unitId && !!input.responsibleId;
      const files = [...(input.mainFile ? [input.mainFile] : []), ...input.attachments];
      const reg: Registry = {
        id, protocolNumber, reference, nature: input.nature, direction,
        subject: input.subject.trim(), summary: input.summary.trim(), sender: input.sender.trim(), recipient: input.recipient.trim(), entity: input.entity.trim(),
        typeId: input.typeId, externalReference: input.externalReference?.trim() || null, documentDate: input.documentDate, registeredAt: now, registeredById: employee.id,
        channel: input.channel, priority: input.priority, confidentiality: input.confidentiality,
        unitId: input.unitId, responsibleId: forward || direction === "saida" ? input.responsibleId : null,
        deadline: input.deadline, notes: input.notes.trim(), mainFile: input.mainFile, attachments: input.attachments,
        status: direction === "entrada" ? (forward ? "em_tratamento" : "pendente_encaminhamento") : "registado",
        receiptConfirmed: false, forwardedAt: forward ? now : null, documentId: null, processId: input.processId ?? null, replyToId: input.replyToId ?? null,
        pages: Math.max(1, files.length), validationCode: validationCode(),
        history: [historyEntry(employee.id, "registo", "Registo efectuado", `${natureInfo.label} ${protocolNumber} — referência ${reference}`)],
      };

      // Documento associado: o documento a expedir (saídas) ou a digitalização da comunicação recebida.
      let doc: Document | undefined = input.documentId ? d.documents.find((x) => x.id === input.documentId) : undefined;
      if (doc) {
        if (doc.registryId) throw new Error("Este documento já está associado a outro registo.");
        doc.registryId = id;
        doc.history.push(historyEntry(employee.id, "registo", "Registo de saída", `${protocolNumber} — ${reference}`));
      } else {
        const docId = uid("doc");
        doc = {
          id: docId, reference, title: reg.subject, subject: reg.subject, description: reg.summary, typeId: input.typeId, category: "Protocolo e Correspondências",
          keywords: [natureInfo.short.toLowerCase(), reg.entity].filter(Boolean), unitId: forward || direction === "saida" ? input.unitId ?? employee.unitId : employee.unitId, sectionId: null,
          authorId: employee.id, responsibleId: reg.responsibleId ?? employee.id, recipient: reg.recipient, createdAt: now, updatedAt: now, deadline: input.deadline,
          status: forward ? "em_analise" : "registado", priority: input.priority, confidentiality: input.confidentiality, processId: input.processId ?? null, registryId: id,
          content: `<p><strong>Remetente:</strong> ${reg.sender}</p><p><strong>Destinatário:</strong> ${reg.recipient}</p><p><strong>Assunto:</strong> ${reg.subject}</p>${reg.externalReference ? `<p><strong>Referência externa:</strong> ${reg.externalReference}</p>` : ""}<hr/><p>${reg.summary || "Comunicação digitalizada."}</p>`,
          fileKind: "pdf", pages: reg.pages, attachments: files,
          versions: [{ id: uid("v"), version: "1.0", authorId: employee.id, createdAt: now, description: direction === "entrada" ? "Digitalização e registo" : "Versão registada para expedição", status: forward ? "em_analise" : "registado", content: reg.summary, attachmentIds: files.map((a) => a.id) }],
          history: [historyEntry(employee.id, "registo", "Registo efectuado", `${natureInfo.label} ${protocolNumber}`)],
          opinions: [], comments: [], signatures: [], relatedIds: [], favoriteOf: [], locked: false, archivedAt: null, retentionYears: d.settings.defaultRetentionYears, isDemo: true,
        };
        d.documents.unshift(doc);
      }
      reg.documentId = doc.id;

      if (forward) {
        reg.history.push(historyEntry(employee.id, "encaminhamento", "Encaminhado", `Para ${employeeName(d, input.responsibleId)}`));
        doc.history.push(historyEntry(employee.id, "encaminhamento", "Encaminhado", `Para ${employeeName(d, input.responsibleId)}`));
        pushInbox(d, { recipientId: input.responsibleId!, senderId: employee.id, entityType: "documento", entityId: doc.id, kind: "encaminhamento", deadline: input.deadline, note: `${natureInfo.label} ${protocolNumber} para tratamento.` });
        pushNotification(d, input.responsibleId!, "documento_encaminhado", `${natureInfo.label} encaminhado`, `${protocolNumber} — ${reg.subject}`, `/documentos/${doc.id}`);
      }
      if (reg.replyToId) {
        const orig = d.registries.find((x) => x.id === reg.replyToId);
        if (orig) {
          orig.status = "respondido";
          orig.history.push(historyEntry(employee.id, "conclusao", "Respondido", `Resposta registada: ${protocolNumber}`));
          closeInbox(d, orig.documentId ?? orig.id);
        }
      }
      d.registries.unshift(reg);
      pushAudit(d, "criacao", "registo", id, `${protocolNumber} — ${reg.subject}`);
      ids = { registry: id, document: doc.id };
    });
    const data = getData();
    return { registry: data.registries.find((x) => x.id === ids.registry)!, document: data.documents.find((x) => x.id === ids.document)! };
  }

  forward(id: string, unitId: string, responsibleId: string, note: string) {
    assertCan([...REGISTRAR], "O encaminhamento administrativo é exclusivo do Secretário autorizado.");
    const { employee } = currentActor();
    mutate((d) => {
      const r = requireReg(d, id);
      if (["concluido", "arquivado"].includes(r.status)) throw new Error("Registo concluído: não pode ser reencaminhado.");
      const first = r.status === "pendente_encaminhamento";
      r.unitId = unitId;
      r.responsibleId = responsibleId;
      r.status = r.direction === "entrada" ? "em_tratamento" : r.status;
      r.forwardedAt = nowIso();
      r.receiptConfirmed = false;
      if (r.direction === "entrada" && !r.recipient.trim()) r.recipient = d.units.find((u) => u.id === unitId)?.name ?? r.recipient;
      const doc = log(d, r, "encaminhamento", first ? "Encaminhado" : "Reencaminhado", `Para ${employeeName(d, responsibleId)}${note ? ` — ${note}` : ""}`);
      if (doc) {
        if (doc.status === "registado") doc.status = "em_analise";
        doc.responsibleId = responsibleId;
        doc.unitId = unitId;
      }
      const entityId = r.documentId ?? r.id;
      closeInbox(d, entityId, employee.id);
      pushInbox(d, { recipientId: responsibleId, senderId: employee.id, entityType: "documento", entityId, kind: "encaminhamento", deadline: r.deadline, note: note || `${REGISTRY_NATURE[r.nature].label} ${r.protocolNumber} para tratamento.` });
      pushNotification(d, responsibleId, "documento_encaminhado", `${REGISTRY_NATURE[r.nature].label} encaminhado`, `${r.protocolNumber} — ${r.subject}`, `/documentos/${entityId}`);
      pushAudit(d, "encaminhamento", "registo", r.id, `${r.protocolNumber} → ${employeeName(d, responsibleId)}`);
    });
  }

  confirmReceipt(id: string) {
    const { employee } = currentActor();
    mutate((d) => {
      const r = requireReg(d, id);
      if (r.responsibleId !== employee.id) throw new PermissionError("Apenas o responsável designado pode confirmar a recepção.");
      if (r.receiptConfirmed) return;
      r.receiptConfirmed = true;
      log(d, r, "consulta", "Recepção confirmada", `Por ${employee.name}`);
    });
  }

  updateAdministrative(id: string, patch: RegistryAdminPatch) {
    assertCan([...REGISTRAR], DENIED);
    mutate((d) => {
      const r = requireReg(d, id);
      if (r.status === "arquivado") throw new Error("Registo arquivado: os dados administrativos não podem ser alterados.");
      const changed = Object.keys(patch).filter((k) => (patch as Record<string, unknown>)[k] !== (r as unknown as Record<string, unknown>)[k]);
      if (!changed.length) return;
      Object.assign(r, patch);
      log(d, r, "edicao", "Dados administrativos actualizados", changed.join(", "));
      pushAudit(d, "alteracao", "registo", r.id, `${r.protocolNumber} — ${changed.join(", ")}`);
    });
  }

  markAwaitingResponse(id: string, note: string) {
    assertCan([...REGISTRAR], DENIED);
    mutate((d) => {
      const r = requireReg(d, id);
      r.status = "aguarda_resposta";
      log(d, r, "encaminhamento", "Aguarda resposta", note || "A aguardar resposta da unidade responsável.");
    });
  }

  recordDispatch(id: string, note: string) {
    assertCan([...REGISTRAR], DENIED);
    mutate((d) => {
      const r = requireReg(d, id);
      if (r.direction !== "saida") throw new Error("Apenas registos de saída são expedidos.");
      if (r.status !== "registado") throw new Error("Este registo já foi expedido.");
      r.status = "expedido";
      const doc = log(d, r, "conclusao", "Expedido", `${r.channel}${note ? ` — ${note}` : ""}`);
      if (doc && !["arquivado"].includes(doc.status) && !doc.signatureFlow?.some((s) => s.status === "pendente")) { doc.status = "concluido"; doc.locked = true; }
      if (doc) closeInbox(d, doc.id);
      pushAudit(d, "alteracao", "registo", r.id, `${r.protocolNumber} expedido`);
    });
  }

  conclude(id: string, note: string) {
    assertCan([...REGISTRAR], DENIED);
    mutate((d) => {
      const r = requireReg(d, id);
      if (r.status === "pendente_encaminhamento") throw new Error("Encaminhe o registo antes de o concluir.");
      r.status = "concluido";
      const doc = log(d, r, "conclusao", "Concluído", note || "Tratamento concluído.");
      if (doc && !["concluido", "arquivado"].includes(doc.status) && !doc.signatureFlow?.some((s) => s.status === "pendente")) { doc.status = "concluido"; doc.locked = true; }
      closeInbox(d, r.documentId ?? r.id);
      pushAudit(d, "alteracao", "registo", r.id, `${r.protocolNumber} concluído`);
    });
  }

  archive(id: string) {
    assertCan("arquivo.administrar", "O arquivo administrativo é efectuado pelo Secretariado.");
    mutate((d) => {
      const r = requireReg(d, id);
      if (!["concluido", "respondido", "expedido"].includes(r.status)) throw new Error("Apenas registos concluídos podem ser arquivados.");
      r.status = "arquivado";
      const doc = log(d, r, "arquivo", "Arquivado", "Transferido para o Arquivo Digital.");
      if (doc) { doc.status = "arquivado"; doc.locked = true; doc.archivedAt = nowIso(); }
      pushAudit(d, "arquivamento", "registo", r.id, r.protocolNumber);
    });
  }
}
