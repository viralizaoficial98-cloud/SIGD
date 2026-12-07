# Guia de apresentação

Preparação: abrir a aplicação e, no ecrã de entrada, seleccionar um dos cinco utilizadores e carregar em **Entrar**; os restantes estão em **Alternar utilizador → Outros utilizadores**. Antes de cada apresentação, usar **Configurações → Área técnica → Repor dados iniciais** (como Responsável de TI) ou recarregar a página. O botão **Alternar utilizador** (barra superior) troca de utilizador sem perder os dados em memória.

> Todos os dados são fictícios. Os circuitos apresentados são exemplos a validar.

---

## Cenário 0 — Circuito institucional completo (recomendado)

1. **PCA** → *Visão Geral*: indicadores de documentos recebidos, aprovações, assinaturas e prioridades; secção «Documentos que aguardam a sua decisão».
2. *Caixa de Entrada* → «Proposta de reforço do dispositivo de segurança»: remetente (Administrador AO), autor (Chefe Operativo), processo, acção solicitada. **Abrir Documento** abre o documento no painel lateral, sem sair da caixa.
3. **Conversar com o Responsável**: a conversa fica associada ao documento e distingue o autor de quem encaminhou. Iniciar uma **chamada de voz**.
4. **Alternar utilizador → Chefe — Operativo**: atender a chamada (painel no canto inferior), responder à mensagem.
5. Voltar ao **PCA** → no documento, **Solicitar Esclarecimento** ao Chefe — Operativo: o documento fica «Aguarda Esclarecimento» e a assinatura deixa de estar disponível.
6. **Chefe — Operativo** responde no documento; o documento regressa a «Aguarda aprovação».
7. **PCA** → **Aprovar e Assinar** (posicionar e confirmar). O documento fica assinado e bloqueado.
8. **Secretário** (Secretária Executiva) → *Aprovações e Despachos → Despachos*: **Formalizar** o despacho pendente; *Protocolo e Correspondências* → registo `cor-fluxo-a` → **Registar resposta** (saída em resposta); a entrada passa a «Respondido».

## Cenário 1 — Correspondência recebida

1. **Secretário** (Secretária Executiva) → *Protocolo e Correspondências* → **Novo Registo**.
2. Natureza «Correspondência recebida» → dados (assunto, remetente, departamento **Recursos Humanos**, responsável) → confirmar com **Encaminhar de imediato**.
3. É gerado o número **PROTO/ENT/…** e o comprovativo imprimível.
4. **Chefe de RH** → *Caixa de Entrada*: o registo aparece por tratar; **Confirmar recepção** no registo e tratar o documento associado.
5. A **Assistente Administrativa do Secretariado** consulta, mas não vê «Novo Registo» (sem delegação).

## Cenário 2 — Solicitação de compra (circuito departamental)

1. **Técnico Operativo — Área Mineira** → *Processos → Iniciar processo* → fluxo **Solicitação de compras**.
2. Indicar assunto, valor estimado (Kz), prazo e documentos associados (opcional) → Iniciar.
3. **Alternar utilizador → Chefe de Departamento — Operativo** → abrir o processo → **Validar / Avançar**.
4. Seguir as etapas (Património e Compras, parecer financeiro) com os perfis indicados no percurso.
5. Aprovação pela administração competente (**Administrador AO** ou **Administradora AF**).
6. Registar a execução e encerrar. O histórico e o percurso visual mostram todas as decisões.

## Cenário 3 — Esclarecimento e despacho

1. **Chefe de Departamento — Contabilidade e Finanças** → *Caixa de Entrada*: pedido de esclarecimento pendente sobre `doc-fluxo-c`; **Responder ao esclarecimento**. O documento regressa a «Aguarda aprovação».
2. **PCA** → *Aprovações e Despachos* → seleccionar o documento → **Aprovar** com despacho.
3. **Secretário** (Secretária Executiva) → *Despachos*: o despacho do PCA aguarda formalização → **Formalizar**; o destinatário recebe-o na caixa de entrada.

## Cenário 4 — Controlo de acesso

1. **Técnica de Marketing e Vendas**.
2. Pesquisar "processamento salarial" (Ctrl + K ou *Documentos*): o mapa salarial confidencial **não aparece**.
3. Abrir a rota directa `/documentos/doc-salarial-nov`: ecrã **Acesso não autorizado**; a tentativa fica registada na auditoria.
4. Trocar para **Administradora AF** (ou **PCA**) e abrir o mesmo endereço: o documento é apresentado.
5. **PCA** → tentar abrir `/configuracoes` ou `/protocolo-e-correspondencias/novo`: acesso não autorizado.

## Cenário 5 — Secretariado e administração da plataforma

1. **Responsável de Tecnologias de Informação** → *Configurações → Utilizadores*: atribuir a delegação «Secretário autorizado» à Assistente Administrativa do Secretariado.
2. Confirmar que a delegação não confere poderes de aprovação nem de assinatura.
3. **Assistente Administrativa do Secretariado** → *Protocolo e Correspondências*: passa a ver **Novo Registo**.

## Cenário 6 — Organograma

1. *Organograma* (vista **Árvore**).
2. Expandir **Administração e Finanças** e os seus departamentos e secções.
3. Seleccionar **Departamento de Recursos Humanos**: painel lateral com responsável, colaboradores e indicadores.
4. Zoom, arrastar, **Ajustar ao ecrã**, alternar para **Lista** ou **Grelha**, pesquisar uma pessoa.
