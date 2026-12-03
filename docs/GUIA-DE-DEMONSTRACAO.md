# Guia de demonstração

Preparação: abrir a aplicação, escolher **PCA** no ecrã de entrada. Antes de cada apresentação, usar **Configurações → Área técnica → Repor dados iniciais**. O botão **Alternar utilizador** (barra superior) troca de perfil sem sair da página.

Cenário recomendado para as assinaturas: como **Administradora AF**, abrir *Aprovações e Despachos*, usar **Aprovar e Assinar** num documento, posicionar a assinatura e confirmar; depois, como **PCA**, assinar a etapa «Autorizado por» (cartão «Aguardam a sua assinatura»). Ver [ASSINATURAS.md](ASSINATURAS.md).

> Todos os dados são fictícios. Os circuitos apresentados são exemplos provisórios.

---

## Cenário 1 — Correspondência recebida

1. Perfil **Secretariado** → *Protocolo Electrónico → Registar entrada*.
2. Preencher remetente, assunto, classificação, unidade **Recursos Humanos** e responsável; activar **Distribuir de imediato**. Registar.
3. É gerado o número **PROTO/ENT/…** e o comprovativo com código QR (imprimível).
4. Trocar para **Chefe de RH** → *Caixa de Entrada*: o documento recebido aparece por tratar.
5. Abrir o documento → **Emitir parecer**.
6. **Encaminhar / Pedir aprovação** à **Administradora AF**.
7. Trocar para **Administradora AF** → *Aprovações* → **Aprovar** (justificação opcional).
8. No documento: **Concluir** e depois **Arquivar**. Confirmar no *Arquivo Digital*.

## Cenário 2 — Solicitação de compra

1. Perfil **Funcionário — Área Mineira** → *Processos → Iniciar processo* → fluxo **Solicitação de compras**.
2. Indicar assunto, valor estimado (Kz), prazo e documentos associados (opcional) → Iniciar.
3. O processo passa ao chefe: trocar para **Chefe Operativo** → abrir o processo → **Validar / Avançar**.
4. Seguir as etapas (Património e Compras, parecer financeiro) trocando para os perfis indicados no percurso ou como **PCA** (pode decidir qualquer etapa).
5. Aprovação pela administração competente (**Administrador AO** ou **Administradora AF**).
6. Registar a execução simulada, encerrar e arquivar. O histórico e o percurso visual mostram todas as decisões.

## Cenário 3 — Aprovação pelo PCA

1. Perfil **PCA** → *Visão Geral*: cartão "Pendentes de aprovação".
2. *Aprovações* → seleccionar um documento.
3. No separador **Pareceres** consultar os pareceres anteriores.
4. **Emitir despacho** (tipo de decisão, texto; despacho com cargo e data).
5. **Aprovar**. Voltar ao painel: os indicadores actualizam-se de imediato.

## Cenário 4 — Produtividade documental

1. **PCA** → *Visão Geral* → secção de gráficos (carga por departamento, eficiência por administração).
2. *Produtividade*: comparar departamentos, filtrar por unidade.
3. Cartão "Pendências atrasadas" ou *Processos?filtro=atrasados* para identificar atrasos.
4. Clicar num colaborador na tabela → ficha do funcionário com a sua carga documental.
5. Sublinhar o aviso: **indicadores de apoio à gestão, não avaliação de desempenho**.

## Cenário 5 — Contrato a vencer

1. **Administradora AF** ou **PCA** → *Notificações* (ou alerta no painel "contratos a vencer").
2. Abrir o contrato → separador de documentação.
3. **Renovar** (nova data de fim e nota).
4. **Enviar para aprovação** ao administrador competente.

## Cenário 6 — Controlo de acesso

1. Perfil **Funcionário — Comercial**.
2. Pesquisar "processamento salarial" (Ctrl + K ou *Documentos*): o mapa salarial confidencial **não aparece**.
3. Abrir a rota directa `/documentos/doc-salarial-nov`: ecrã **Acesso não autorizado**; a tentativa fica na auditoria simulada.
4. Trocar para **Administradora AF** (ou **PCA**) e abrir o mesmo endereço: o documento é apresentado.
5. Opcional: **Administrador de Sistema** → *Auditoria* → filtro "Acesso negado".

## Cenário 7 — Organograma

1. *Organograma* (vista **Árvore**).
2. **Administração e Finanças** já está expandida; clicar em **+** para expandir os departamentos e secções.
3. Seleccionar **Departamento de Recursos Humanos**: painel lateral com responsável, colaboradores e indicadores.
4. **Ficha da unidade** → separadores Equipa, Documentos, Processos, Tarefas.
5. Reorganizar a visualização: zoom (Ctrl + roda ou botões), arrastar, **Ajustar ao ecrã**, alternar para **Lista** ou **Grelha**, pesquisar uma pessoa.

## Cenário 8 — Assistente documental

1. Abrir o **ALFA Assistente** (ícone de estrelas na barra superior).
2. Perguntar: "Quais contratos estão próximos do vencimento?"
3. O assistente responde com base nos dados de demonstração **autorizados para o perfil actual** (sem IA real).
4. Abrir um contrato a partir da resposta e consultar os detalhes.
