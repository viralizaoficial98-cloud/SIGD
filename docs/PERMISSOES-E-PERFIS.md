# Permissões e perfis

> As regras abaixo são uma **proposta para validação** com a ALFA 5 e estão implementadas apenas no navegador (`src/lib/permissions`). Não constituem segurança real: em produção serão aplicadas no servidor.

## Três camadas de controlo

1. **Permissões funcionais** por perfil (`src/config/roles.ts`): visualizar, criar, editar, encaminhar, aprovar, rejeitar, despachar, arquivar, exportar, gerir utilizadores, configurar departamentos, consultar auditoria.
2. **Âmbito hierárquico** (`scopeUnitIds`):
   - PCA, Auditor Interno e Administrador Independente: toda a empresa;
   - Administradora AF / Administrador AO: o respectivo pelouro;
   - Chefe de Departamento e Funcionário: o seu departamento;
   - Chefe de Secção: a sua secção (com confidencialidade reduzida para o resto do departamento);
   - Secretariado: Secretariado e Presidência;
   - Administrador de Sistema: nenhum conteúdo de negócio.
3. **Confidencialidade** (1 Público interno → 5 Estritamente confidencial): cada perfil tem um nível máximo.

## Regras especiais

- O autor, o responsável e os intervenientes (aprovadores, destinatários de encaminhamento) vêem sempre o documento.
- Documentos de nível 1 são visíveis a todos os perfis com acesso a conteúdo.
- **Processamento salarial**: restrito às chefias de RH, Administração AF, PCA e Auditor Interno, independentemente do âmbito.
- **Administrador de Sistema**: gere utilizadores, perfis e configurações; vê apenas documentos de nível 1; não acede a reuniões confidenciais nem a contratos.
- Documentos aprovados, concluídos, arquivados ou bloqueados não são editáveis; só o autor elimina rascunhos.
- Indicadores de desempenho individuais só são visíveis para o próprio e para a sua hierarquia.
- Acesso a rotas (`ROUTE_RULES`): Auditoria (consultar auditoria), Configurações (gerir utilizadores ou configurar departamentos), Produtividade (perfis de gestão), Relatórios (exportar), Protocolo (secretariado e gestão), Aprovações (aprovar), Contratos (excepto funcionários e administração técnica).
- Tentativas de acesso negado são registadas na auditoria simulada.

## Perfis

| Perfil | Âmbito | Conf. máx. | Destaques |
| --- | --- | --- | --- |
| PCA | Empresa | 5 | Aprovação final, despachos, painel executivo |
| Administrador AF | Pelouro AF | 4 | Finanças, RH, Património, Comercial |
| Administrador AO | Pelouro AO | 4 | Operações, Valores e Alarmes, CENFORSEG |
| Administrador Independente | Empresa (leitura) | 3 | Acompanhamento não executivo |
| Chefe de Departamento | Departamento | 4 | Aprovação departamental |
| Chefe de Secção | Secção | 3 | Tratamento e encaminhamento |
| Secretariado | Secretariado/Presidência | 3 | Protocolo, correspondência, agenda |
| Funcionário | Departamento | 2 | Criação e tratamento |
| Auditor Interno | Empresa (leitura) | 4 | Auditoria e conformidade |
| Administrador de Sistema | — | 1 | Contas e configuração técnica |

A matriz completa está disponível na aplicação em *Configurações → Matriz de permissões*.
