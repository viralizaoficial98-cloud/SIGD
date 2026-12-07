# Assinaturas

> As assinaturas desta fase são **imagens** apostas pelo próprio signatário após confirmação expressa. Não constituem assinatura digital certificada e **não têm validade jurídica**. Nunca são apresentadas como certificadas.

## Princípios

- A imagem da assinatura fica **exclusivamente em memória** (`useData().userSignatures`), associada ao funcionário. Não é usada base de dados, `localStorage`, IndexedDB nem serviços externos; recarregar a página repõe os dados iniciais.
- **Só o próprio** pode utilizar a sua assinatura: `MockSignatureService.approveAndSign` recusa qualquer pedido em que `signatureOwnerId` seja diferente do utilizador activo.
- **Nunca automática**: a assinatura só é aposta após a caixa de confirmação expressa (`confirmed: true`).
- Os dados iniciais usam **traços fictícios** gerados em SVG (`src/mocks/signatures/fictitious.ts`); não existem assinaturas reais no repositório.

## Registar a assinatura — Meu Perfil → Minha Assinatura

| Modo | Funcionalidades |
| --- | --- |
| Desenhar | Tela com rato, toque ou caneta (pressão), desfazer último traço, limpar, confirmar e pré-visualizar |
| Carregar Ficheiro | PNG, JPEG ou WEBP (até 4 MB), pré-visualização, recorte, redimensionamento, remoção automática de margens e do fundo claro, substituir e remover |

Componentes: `src/components/signatures/{signature-pad,signature-upload,signature-editor}.tsx`; processamento de imagem em `src/lib/signatures/image.ts`.

## Aprovar e Assinar

Disponível em **Aprovações e Despachos** e no detalhe do documento (acção principal quando é a vez do utilizador).

1. **Rever** — dados do documento (referência, título, tipo, departamento, versão, etapa) e do signatário (nome, cargo, departamento, data e hora); campo opcional «Observações ou despacho».
2. **Assinatura** — usar a assinatura registada, desenhar uma nova ou carregar ficheiro. Se o utilizador ainda não tiver assinatura, pode registá-la no próprio diálogo.
3. **Posicionar** — por omissão, a assinatura ocupa a área do modelo («Aprovado por», «Autorizado por», …). Em «Posição personalizada» pode arrastar, redimensionar, escolher a página e usar as setas do teclado.
4. **Confirmar** — caixa de confirmação expressa e botão «Confirmar aprovação e assinatura».

A marca apresentada no documento inclui a imagem, nome, cargo, departamento, data no formato `DD/MM/AAAA — HHhMM` e a versão.

## Vários signatários

O circuito (`Document.signatureFlow`) é definido na criação do documento («Opções avançadas → Exige assinatura») ou em **Mais → Definir signatários**. Cada etapa tem um rótulo (Elaborado / Verificado / Aprovado / Autorizado por) e um signatário.

- As etapas são assinadas **por ordem**; após cada assinatura, o documento segue para o signatário seguinte (caixa de entrada e notificação).
- Enquanto houver etapas por assinar, o estado é **Aguarda assinatura** e o documento **não pode ser concluído**.
- Concluída a última etapa, o estado passa a **Assinado** e a versão fica **bloqueada**.
- Enquanto o documento estiver em **Aguarda esclarecimento**, a aprovação e a assinatura ficam indisponíveis (interface e serviços); retomam após a resposta.
- Ninguém assina em nome de outro: o serviço só aceita a assinatura do utilizador actual.
- Uma **nova versão** marca as assinaturas anteriores como substituídas e reinicia o circuito: exige nova aprovação e nova assinatura.

O separador **Assinaturas** do documento lista signatário, cargo, departamento, data, hora, versão e estado de cada etapa.
