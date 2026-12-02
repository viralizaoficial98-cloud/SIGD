import type { DocumentTemplate, DocumentTypeId } from "@/types";
import type { Rng } from "@/lib/utils/random";

/* Gerador de conteúdo institucional FICTÍCIO para os documentos de demonstração. */

const p = (s: string) => `<p>${s}</p>`;

export function generateContent(rng: Rng, typeId: DocumentTypeId, title: string, unitName: string, recipient: string): string {
  const intro = p(`O presente documento, elaborado no âmbito das competências de <strong>${unitName}</strong>, tem por objecto: <em>${title.toLowerCase()}</em>.`);
  switch (typeId) {
    case "relatorio":
    case "relatorio_operacional": {
      const rows = ["Actividades planeadas", "Actividades executadas", "Ocorrências registadas", "Acções correctivas", "Taxa de execução"]
        .map((r, i) => `<tr><td>${r}</td><td>${i === 4 ? rng.int(78, 99) + "%" : rng.int(4, 60)}</td><td>${i === 4 ? rng.int(75, 98) + "%" : rng.int(4, 60)}</td></tr>`)
        .join("");
      return [
        "<h2>1. Enquadramento</h2>",
        intro,
        p("A informação aqui apresentada é fictícia e destina-se exclusivamente à demonstração da plataforma ALFA 5 | SIGD."),
        "<h2>2. Indicadores do período</h2>",
        `<table><thead><tr><th>Indicador</th><th>Período actual</th><th>Período anterior</th></tr></thead><tbody>${rows}</tbody></table>`,
        "<h2>3. Principais constatações</h2>",
        "<ul><li>Cumprimento global dos procedimentos internos aplicáveis.</li><li>Necessidade de reforço do acompanhamento documental dos prazos.</li><li>Oportunidade de melhoria na partilha de informação entre unidades.</li></ul>",
        "<h2>4. Recomendações</h2>",
        p("Recomenda-se a aprovação do presente relatório e o acompanhamento das acções identificadas pela chefia competente."),
      ].join("");
    }
    case "memorando":
    case "circular":
      return [
        p(`<strong>Para:</strong> ${recipient}`),
        p(`<strong>De:</strong> ${unitName}`),
        p(`<strong>Assunto:</strong> ${title}`),
        "<hr/>",
        intro,
        p("Neste sentido, solicita-se a todos os colaboradores abrangidos a observância das orientações seguintes:"),
        "<ol><li>Cumprimento rigoroso dos prazos estabelecidos;</li><li>Registo de todos os documentos na plataforma SIGD;</li><li>Comunicação imediata à chefia de quaisquer constrangimentos.</li></ol>",
        p("Contamos com a habitual colaboração de todos."),
      ].join("");
    case "despacho":
      return [
        intro,
        p("Considerando a informação constante do processo e os pareceres emitidos pelas unidades competentes;"),
        p("Ao abrigo das competências que me estão conferidas, <strong>determino</strong>:"),
        "<ol><li>A aprovação do solicitado, nos termos propostos;</li><li>O acompanhamento da execução pela unidade proponente;</li><li>A comunicação do presente despacho aos interessados.</li></ol>",
        p("Cumpra-se."),
      ].join("");
    case "parecer":
      return [
        "<h2>I. Objecto</h2>",
        intro,
        "<h2>II. Análise</h2>",
        p("Analisada a documentação remetida, verifica-se que a mesma se encontra, no essencial, conforme os normativos internos aplicáveis, sem prejuízo das observações seguintes."),
        "<ul><li>Recomenda-se a clarificação das obrigações das partes;</li><li>Deve ser assegurada a confidencialidade da informação partilhada;</li><li>Os prazos devem ser fixados de forma expressa.</li></ul>",
        "<h2>III. Conclusão</h2>",
        p("Somos de parecer <strong>favorável</strong>, condicionado à introdução das alterações acima referidas."),
      ].join("");
    case "requisicao":
      return [
        intro,
        "<h2>Bens / serviços solicitados</h2>",
        `<table><thead><tr><th>Descrição</th><th>Qtd.</th><th>Valor estimado</th></tr></thead><tbody>
          <tr><td>Item de demonstração A</td><td>${rng.int(2, 20)}</td><td>${(rng.int(50, 400) * 1000).toLocaleString("pt-PT")} Kz</td></tr>
          <tr><td>Item de demonstração B</td><td>${rng.int(1, 10)}</td><td>${(rng.int(20, 200) * 1000).toLocaleString("pt-PT")} Kz</td></tr>
          <tr><td>Item de demonstração C</td><td>${rng.int(1, 5)}</td><td>${(rng.int(10, 90) * 1000).toLocaleString("pt-PT")} Kz</td></tr>
        </tbody></table>`,
        "<h2>Justificação</h2>",
        p("A presente requisição destina-se a assegurar a continuidade operacional da unidade requerente."),
      ].join("");
    case "acta":
      return [
        intro,
        p("Aos dias do mês corrente, reuniram-se os membros convocados, com a seguinte ordem de trabalhos:"),
        "<ol><li>Leitura e aprovação da acta anterior;</li><li>Análise do desempenho documental;</li><li>Assuntos diversos.</li></ol>",
        "<h2>Deliberações</h2>",
        "<ul><li>Aprovada por unanimidade a acta anterior.</li><li>Atribuída à chefia competente a elaboração de plano de acção.</li></ul>",
        p("Nada mais havendo a tratar, foi encerrada a reunião, da qual se lavrou a presente acta."),
      ].join("");
    default:
      return [
        intro,
        p("Para os devidos efeitos, junta-se a informação necessária à apreciação do assunto em epígrafe."),
        p("Solicita-se a análise e o tratamento que se entenderem adequados, dentro do prazo estabelecido."),
        p("Sem outro assunto de momento, apresentamos os melhores cumprimentos."),
      ].join("");
  }
}

const tpl = (id: string, name: string, typeId: DocumentTypeId, description: string, content: string, usage: number): DocumentTemplate => ({
  id, name, typeId, description, unitId: null, content, usageCount: usage, updatedAt: new Date(2026, 8, 20).toISOString(),
});

export const TEMPLATES_SEED: DocumentTemplate[] = [
  tpl("tpl-oficio", "Ofício institucional", "oficio", "Comunicação formal com entidades externas.", "<p><strong>Exmo(a). Senhor(a)</strong><br/>[Entidade destinatária]</p><p><strong>Assunto:</strong> [Assunto]</p><p>Vimos, por este meio, [desenvolver o assunto].</p><p>Sem outro assunto de momento, apresentamos os nossos melhores cumprimentos.</p>", 142),
  tpl("tpl-memorando", "Memorando interno", "memorando", "Comunicação interna entre unidades orgânicas.", "<p><strong>Para:</strong> [Destinatário]</p><p><strong>De:</strong> [Unidade]</p><p><strong>Assunto:</strong> [Assunto]</p><hr/><p>[Conteúdo do memorando]</p>", 231),
  tpl("tpl-circular", "Circular", "circular", "Orientações de aplicação geral.", "<p><strong>Circular n.º [n]/[ano]</strong></p><p>Para conhecimento e cumprimento de todos os colaboradores:</p><ol><li>[Orientação 1]</li><li>[Orientação 2]</li></ol>", 48),
  tpl("tpl-despacho", "Despacho", "despacho", "Decisão formal da Presidência ou Administração.", "<p>Considerando [fundamentação];</p><p>Ao abrigo das competências que me estão conferidas, <strong>determino</strong>:</p><ol><li>[Decisão]</li></ol><p>Cumpra-se.</p>", 67),
  tpl("tpl-acta", "Acta de reunião", "acta", "Registo formal de reuniões e deliberações.", "<p>Aos [data], reuniram-se [participantes], com a seguinte ordem de trabalhos:</p><ol><li>[Ponto 1]</li></ol><h2>Deliberações</h2><ul><li>[Deliberação]</li></ul>", 39),
  tpl("tpl-relatorio", "Relatório de actividades", "relatorio", "Relatório periódico estruturado.", "<h2>1. Enquadramento</h2><p>[Texto]</p><h2>2. Indicadores</h2><table><thead><tr><th>Indicador</th><th>Valor</th></tr></thead><tbody><tr><td>[Indicador]</td><td>[Valor]</td></tr></tbody></table><h2>3. Conclusões</h2><p>[Texto]</p>", 118),
  tpl("tpl-rel-op", "Relatório operacional", "relatorio_operacional", "Relatório de actividade operacional (dados fictícios).", "<h2>1. Período</h2><p>[Período]</p><h2>2. Ocorrências</h2><p>[Descrição]</p><h2>3. Medidas adoptadas</h2><p>[Medidas]</p>", 96),
  tpl("tpl-requisicao", "Requisição de bens e serviços", "requisicao", "Pedido interno de aquisição.", "<h2>Bens / serviços</h2><table><thead><tr><th>Descrição</th><th>Qtd.</th><th>Valor estimado</th></tr></thead><tbody><tr><td>[Item]</td><td>[Qtd]</td><td>[Valor] Kz</td></tr></tbody></table><h2>Justificação</h2><p>[Justificação]</p>", 175),
  tpl("tpl-declaracao", "Declaração", "declaracao", "Declarações institucionais diversas.", "<p>Para os devidos efeitos, declara-se que [nome], com o número de funcionário [n.º], [conteúdo da declaração].</p><p>Por ser verdade, e me ter sido solicitada, passa-se a presente declaração.</p>", 84),
  tpl("tpl-os", "Ordem de serviço", "ordem_servico", "Instruções de execução operacional.", "<p><strong>Ordem de Serviço n.º [n]</strong></p><p><strong>Executante:</strong> [Unidade]</p><p><strong>Instruções:</strong></p><ol><li>[Instrução]</li></ol><p><strong>Prazo:</strong> [Prazo]</p>", 73),
  tpl("tpl-convocatoria", "Convocatória", "convocatoria", "Convocação para reuniões e sessões.", "<p>Convocam-se [destinatários] para a reunião a realizar em [data], pelas [hora], em [local], com a seguinte ordem de trabalhos:</p><ol><li>[Ponto]</li></ol>", 52),
  tpl("tpl-parecer", "Parecer técnico", "parecer", "Parecer técnico ou jurídico estruturado.", "<h2>I. Objecto</h2><p>[Objecto]</p><h2>II. Análise</h2><p>[Análise]</p><h2>III. Conclusão</h2><p>Somos de parecer [favorável/desfavorável].</p>", 61),
  tpl("tpl-contrato", "Minuta de contrato", "contrato", "Minuta base de contrato (demonstração).", "<p>Entre <strong>ALFA 5, S.A.</strong> e <strong>[Entidade]</strong>, é celebrado o presente contrato, que se rege pelas cláusulas seguintes:</p><h3>Cláusula 1.ª — Objecto</h3><p>[Objecto]</p><h3>Cláusula 2.ª — Vigência</h3><p>[Vigência]</p><h3>Cláusula 3.ª — Confidencialidade</h3><p>[Cláusula]</p>", 29),
  tpl("tpl-auto", "Auto de entrega", "auto_entrega", "Registo de entrega de bens ou equipamentos.", "<p>Aos [data], procedeu-se à entrega dos bens abaixo discriminados:</p><table><thead><tr><th>Bem</th><th>N.º de série</th><th>Estado</th></tr></thead><tbody><tr><td>[Bem]</td><td>[Série]</td><td>[Estado]</td></tr></tbody></table><p>Entregou: ____________ Recebeu: ____________</p>", 44),
  tpl("tpl-procedimento", "Procedimento interno", "procedimento", "Descrição normalizada de procedimentos.", "<h2>1. Objectivo</h2><p>[Objectivo]</p><h2>2. Âmbito</h2><p>[Âmbito]</p><h2>3. Responsabilidades</h2><p>[Responsabilidades]</p><h2>4. Descrição</h2><ol><li>[Passo]</li></ol>", 22),
];
