# Comunicação interna: mensagens e chamadas

## Mensagens

- **Página** `/mensagens` e **painel lateral rápido** (ícone de mensagens na barra superior, disponível em todas as páginas).
- Lista de conversas com pesquisa, contadores de não lidas, último conteúdo e disponibilidade do colega.
- Conversa com resposta a mensagens, anexos (apenas na sessão do navegador), confirmação de leitura («Enviada» / «Lida») e envio com *Enter*.
- **Contexto documental:** ao abrir uma conversa a partir de um documento, processo, aprovação ou item da caixa de entrada («Conversar com o Responsável»), a conversa fica associada ao documento e apresenta o cartão de contexto com referência, estado, **autor original** e **quem encaminhou**, distinguindo-os.
- Uma conversa por par de pessoas e por documento. As notificações de nova mensagem não se repetem enquanto a conversa tiver mensagens por ler.

> As mensagens e as chamadas **não substituem** decisões formais: aprovar, devolver, assinar, emitir parecer ou despacho são sempre acções próprias do documento, com registo no histórico.

## Chamadas

Interface preparada para WebRTC, sem servidor de sinalização, serviços pagos ou integrações externas, e **sem pedir acesso à câmara nem ao microfone**.

| Estado | Descrição |
| --- | --- |
| A chamar | Chamada iniciada (voz ou vídeo); o destinatário vê «Chamada recebida» ao entrar com o seu utilizador |
| Em curso | Após «Atender»: duração, desligar/ligar microfone e câmara |
| Recusada / Não atendida / Cancelada | Termina sem ligação; sem resposta em 90 segundos fica «não atendida» |
| Terminada | Regista a duração no histórico de chamadas e na conversa |

A sinalização é local (estado em memória): `src/services/mock/messages.ts` (`MockCallService`). Para produção, substituir o serviço por um que use `RTCPeerConnection` e um canal de sinalização, mantendo o contrato `CallService` (ver [INTEGRACAO-FUTURA-BACKEND.md](INTEGRACAO-FUTURA-BACKEND.md)).

## Disponibilidade

Indicativa e determinística (`src/lib/presence.ts`), calculada a partir do horário de trabalho; não há presença em tempo real sem backend.
