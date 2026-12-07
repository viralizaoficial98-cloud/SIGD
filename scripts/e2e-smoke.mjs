/* Testes de ponta a ponta (Playwright) — cenários funcionais da plataforma.
   Pré-requisito: aplicação a correr (npm run build && npm start, ou npm run dev).
   Utilização: BASE_URL=http://127.0.0.1:3015 node scripts/e2e-smoke.mjs

   Os dados vivem apenas na memória do navegador: os cenários que envolvem vários
   utilizadores alternam de utilizador pela interface e navegam no próprio cliente,
   para que o estado (registos, mensagens, assinaturas) se mantenha.

   Cenários (§16):
    1 login com os 5 utilizadores          11 envio e resposta de mensagens
    2 PCA sem acções de criação/registo     12 ciclo de esclarecimento
    3 rotas administrativas bloqueadas      13 estados das chamadas
    4 abrir todos os documentos da caixa    14 PCA aprova e assina
    5 documento com processo sem sair       15 documento assinado bloqueado
    6 Secretário regista correspondência    16 permissões do Secretariado e do GAT
    7 outros perfis não registam            17 menus, botões e rotas
    8 encaminhamento para departamento      18 responsividade
    9 circuito chefe → administração → PCA  19 tema claro e escuro
   10 conversa contextual                   20 sem erros de consola nem ligações quebradas */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  console.error("Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}
const { chromium, devices } = playwright;

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3015";
const SESSION_KEY = "alfa5-sigd-sessao";
const IGNORED = [/favicon/i, /Download the React DevTools/i];
/* Termos que não podem aparecer em texto visível. */
const FORBIDDEN = /SIGD|demonstra[cç][aã]o|\bdemo\b|prot[oó]tipo|simula[cç][aã]o|simulad[oa]/i;

const ROUTES = [
  "/dashboard", "/caixa-de-entrada", "/meus-documentos", "/meu-perfil", "/notificacoes", "/documentos", "/documentos/novo", "/documentos/modelos", "/documentos/favoritos",
  "/protocolo-correspondencias", "/protocolo-correspondencias/novo", "/protocolo-correspondencias/cor-fluxo-a", "/mensagens", "/arquivo",
  "/processos", "/processos/novo", "/processos/workflows", "/aprovacoes", "/despachos", "/tarefas", "/calendario", "/contratos", "/reunioes", "/actas",
  "/comunicacao", "/organograma", "/departamentos", "/funcionarios", "/produtividade", "/relatorios", "/auditoria", "/configuracoes",
  "/configuracoes/utilizadores", "/configuracoes/perfis", "/configuracoes/permissoes", "/configuracoes/departamentos", "/configuracoes/workflows", "/configuracoes/modelos",
  "/documentos/doc-fluxo-a",
];
const PROFILES = ["u-pca", "u-secretariado", "u-adm-af", "u-chefe-fin", "u-func-fin", "u-admin-sis", "u-chefe-rh", "u-func-ops"];

const failures = [];
const passed = [];
const browser = await chromium.launch();
const check = (cond, msg) => { if (!cond) failures.push(msg); return !!cond; };

/* ------------------------------------------------------------- utilitários */
async function open(viewport = { width: 1440, height: 900 }, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !IGNORED.some((r) => r.test(m.text()))) errors.push(m.text()); });
  return { context, page, errors };
}
async function loginAs(page, userId, path = "/dashboard") {
  await page.goto(`${BASE}/login`);
  await page.evaluate(([k, id]) => sessionStorage.setItem(k, JSON.stringify({ state: { userId: id, remember: true, sidebarCollapsed: false }, version: 0 })), [SESSION_KEY, userId]);
  await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 90_000 });
}
/** Navegação no cliente (mantém os dados em memória). */
async function go(page, path) {
  await page.evaluate((p) => window.next.router.push(p), path);
  await page.waitForURL((u) => u.pathname + u.search === path || u.pathname === path.split("?")[0], { timeout: 15_000 });
  await page.waitForTimeout(500);
}
/** Alterna o utilizador pela interface (mantém os dados em memória). */
async function switchUser(page, label) {
  await page.getByTestId("alternar-utilizador").first().click();
  const target = page.getByRole("button", { name: new RegExp(label) }).first();
  const others = page.getByRole("button", { name: /Outros utilizadores/ });
  if (!(await target.count()) && (await others.getAttribute("aria-expanded")) !== "true") await others.click();
  await target.click();
  await page.waitForURL(/\/dashboard/, { timeout: 15_000 });
  await page.waitForTimeout(500);
}
/** Ecrã «Acesso não autorizado» (identificado pelo componente, não pelo texto: há dados com essa expressão). */
const denied = async (page) => {
  await page.getByTestId("acesso-negado").first().waitFor({ timeout: 4_000 }).catch(() => {});
  return /acesso-negado/.test(page.url()) || (await page.getByTestId("acesso-negado").count()) > 0;
};
async function scenario(n, title, fn) {
  const before = failures.length;
  try { await fn(); } catch (e) { failures.push(`[${n}] ${title}: excepção — ${e.message.split("\n")[0]}`); }
  if (failures.length === before) passed.push(`${n}. ${title}`);
  process.stdout.write(failures.length === before ? "✓" : "✗");
}

/* ------------------------------------------------------------- 1. Login */
const QUICK = ["u-pca", "u-secretariado", "u-adm-af", "u-chefe-fin", "u-func-fin"];
await scenario(1, "Login com os cinco utilizadores e selecção directa", async () => {
  const { context, page, errors } = await open();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  check(await page.locator("img[src*='alfa5-logo']").count(), "[1] logótipo ausente no login");
  check(!(await page.locator("[data-group]").count()), "[1] selecção por categorias ainda presente");
  const ids = await page.locator("[data-user]").evaluateAll((els) => els.map((e) => e.getAttribute("data-user")));
  check(JSON.stringify(ids) === JSON.stringify(QUICK), `[1] utilizadores apresentados: ${ids.join(", ")}`);
  for (const t of ["Presidente do Conselho de Administração (PCA)", "Secretário", "Administrador de Administração e Finanças", "Chefe do Departamento de Finanças", "Funcionário"]) check(await page.getByText(t, { exact: true }).count(), `[1] título «${t}» em falta`);
  await context.close();
  // Cada um dos cinco entra directamente (selecção + Entrar) e chega à sua área de trabalho.
  for (const id of QUICK) {
    const c = await open();
    await c.page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await c.page.locator(`[data-user='${id}']`).click();
    check((await c.page.locator(`[data-user='${id}']`).getAttribute("aria-checked")) === "true", `[1] ${id} sem estado seleccionado`);
    await c.page.getByRole("button", { name: /^Entrar/ }).click();
    await c.page.waitForURL(/\/dashboard/, { timeout: 15_000 });
    check(await c.page.getByTestId("saudacao").waitFor({ timeout: 15_000 }).then(() => true, () => false), `[1] ${id}: visão geral não apresentada após o login`);
    if (id === "u-pca") check(await c.page.getByTestId("painel-executivo").count(), "[1] PCA sem painel executivo");
    if (id === "u-secretariado") check(await c.page.getByTestId("painel-secretariado").count(), "[1] Secretário sem painel do Secretariado");
    // «Alternar utilizador» apresenta os mesmos cinco utilizadores em primeiro lugar.
    await c.page.getByTestId("alternar-utilizador").first().click();
    const sw = await c.page.getByTestId("utilizadores-principais").locator("[data-user]").evaluateAll((els) => els.map((e) => e.getAttribute("data-user")));
    check(JSON.stringify(sw) === JSON.stringify(QUICK), `[1] alternar utilizador apresenta: ${sw.join(", ")}`);
    await c.page.keyboard.press("Escape");
    check(!c.errors.length, `[1] ${id} erros: ${c.errors.join(" | ")}`);
    await c.context.close();
  }
  check(!errors.length, `[1] erros: ${errors.join(" | ")}`);
});

/* ------------------------------------------------------------- 2 e 3. PCA */
await scenario(2, "PCA sem acções de criação, registo ou configuração", async () => {
  const { context, page, errors } = await open();
  await loginAs(page, "u-pca");
  check(await page.getByTestId("painel-executivo").count(), "[2] painel executivo do PCA ausente");
  check(!(await page.getByTestId("novo-documento").count()), "[2] PCA vê «Novo Documento»");
  const nav = await page.locator("nav[aria-label='Navegação principal']").first().innerText();
  for (const l of ["Visão Geral", "Caixa de Entrada", "Documentos", "Protocolo e Correspondências", "Processos", "Aprovações e Despachos", "Arquivo Digital", "Organograma", "Departamentos", "Funcionários", "Mensagens", "Relatórios"]) check(nav.includes(l), `[2] menu do PCA sem «${l}»`);
  for (const l of ["Configurações", "Meus Documentos"]) check(!nav.includes(l), `[2] menu do PCA não devia ter «${l}»`);
  const qa = await page.getByTestId("accoes-rapidas").innerText();
  for (const l of ["Consultar Aprovações", "Assinaturas Pendentes", "Consultar Processos", "Consultar Relatórios"]) check(qa.includes(l), `[2] acção rápida «${l}» em falta`);
  await go(page, "/protocolo-correspondencias");
  check(!(await page.getByTestId("novo-registo").count()), "[2] PCA vê «Novo Registo»");
  await go(page, "/documentos/doc-fluxo-a");
  await page.getByRole("button", { name: /Mais/ }).click();
  const menu = await page.getByRole("menu").innerText().catch(() => "");
  for (const l of ["Editar", "Duplicar", "Nova versão", "Definir signatários"]) check(!menu.includes(l), `[2] PCA vê «${l}» no documento`);
  await page.keyboard.press("Escape");
  check(!errors.length, `[2] erros: ${errors.join(" | ")}`);
  await context.close();
});

await scenario(3, "Rotas administrativas bloqueadas ao PCA", async () => {
  const { context, page } = await open();
  await loginAs(page, "u-pca");
  for (const r of ["/configuracoes", "/configuracoes/utilizadores", "/configuracoes/permissoes", "/protocolo-correspondencias/novo", "/documentos/novo", "/processos/novo", "/processos/workflows"]) {
    await go(page, r);
    check(await denied(page), `[3] PCA acede a ${r}`);
  }
  await context.close();
});

/* ------------------------------------------------------------- 4 e 5. Caixa de entrada */
await scenario(4, "Abrir todos os documentos da caixa de entrada", async () => {
  for (const user of ["u-pca", "u-chefe-ops", "u-secretariado"]) {
    const { context, page, errors } = await open();
    await loginAs(page, user, "/caixa-de-entrada?estado=todos");
    const items = page.getByTestId("item-caixa");
    const n = await items.count();
    check(n > 0, `[4] ${user}: caixa de entrada vazia`);
    for (let i = 0; i < Math.min(n, 25); i++) {
      await items.nth(i).click();
      const title = await page.getByTestId("titulo-item").innerText();
      check(!/indisponível/i.test(title), `[4] ${user}: item ${i + 1} sem documento/processo associado`);
      for (const f of ["Remetente", "Departamento de origem", "Tipo", "Data de recepção", "Prioridade", "Prazo", "Estado", "Processo", "Acção solicitada"]) {
        if (i === 0) check((await page.getByTestId("campos-item").innerText()).includes(f), `[4] campo «${f}» em falta`);
      }
      const btn = page.getByTestId("abrir-documento");
      if (await btn.count()) {
        await btn.click();
        const sheet = page.getByTestId("pre-visualizacao-documento");
        await sheet.waitFor({ timeout: 5000 });
        const ok = await sheet.getByTestId("document-paper").count() || /Documento indisponível/.test(await sheet.innerText());
        check(ok, `[4] ${user}: item ${i + 1} — pré-visualização sem conteúdo`);
        await page.keyboard.press("Escape");
        await sheet.waitFor({ state: "detached", timeout: 5000 }).catch(() => {});
      } else {
        check(await page.getByTestId("documentos-processo").count(), `[4] ${user}: item ${i + 1} de processo sem lista de documentos`);
      }
    }
    check(!errors.length, `[4] ${user}: erros: ${errors.slice(0, 3).join(" | ")}`);
    await context.close();
  }
});

await scenario(5, "Documento ligado a processo aberto sem sair da caixa", async () => {
  let found = false;
  for (const user of ["u-pca", "u-adm-af", "u-adm-ao", "u-chefe-rh", "u-chefe-ops", "u-chefe-fin", "u-func-ops"]) {
    const { context, page } = await open();
    await loginAs(page, user, "/caixa-de-entrada?estado=todos");
    const items = page.getByTestId("item-caixa");
    const n = await items.count();
    for (let i = 0; i < n && !found; i++) {
      await items.nth(i).click();
      if (!(await page.getByTestId("consultar-processo").count())) continue;
      found = true;
      check(await page.getByTestId("abrir-documento").count(), "[5] acção principal «Abrir Documento» ausente");
      await page.getByTestId("abrir-documento").click();
      await page.getByTestId("pre-visualizacao-documento").waitFor({ timeout: 5000 });
      check(/\/caixa-de-entrada/.test(page.url()), "[5] abrir o documento saiu da caixa de entrada");
      await page.getByTestId("separador-historico").click();
      await page.keyboard.press("Escape");
    }
    await context.close();
    if (found) break;
  }
  check(found, "[5] nenhum item com documento associado a processo");
});

/* ------------------------------------------------------------- 6, 7 e 8. Protocolo */
const SUBJECT = `Pedido de visita técnica ${Date.now().toString().slice(-5)}`;
await scenario(6, "Secretário autorizado regista correspondência (e 8: encaminha ao departamento)", async () => {
  const { context, page, errors } = await open();
  await loginAs(page, "u-secretariado");
  check(await page.getByTestId("painel-secretariado").count(), "[6] painel do Secretariado ausente");
  await go(page, "/protocolo-correspondencias");
  await page.getByTestId("novo-registo").click();
  await page.waitForURL(/\/novo/);
  await page.locator("[data-nature='correspondencia_recebida']").click();
  await page.getByRole("button", { name: /Seguinte/ }).click();
  await page.locator("#r-subject").fill(SUBJECT);
  await page.locator("#r-sender").fill("Complexo Logístico Exemplo");
  if (!(await page.locator("#r-recipient").inputValue())) await page.locator("#r-recipient").fill("ALFA 5, S.A.");
  await page.locator("#r-unit").selectOption("ops");
  await page.getByRole("button", { name: /Seguinte/ }).click();
  await page.getByTestId("confirmar-registo").click();
  await page.getByText(/PROTO\/ENT\//).first().waitFor({ timeout: 10_000 });
  // 8: o chefe do departamento recebe o registo na caixa de entrada (mesma sessão do navegador).
  await switchUser(page, "Chefe de Departamento — Operativo");
  await go(page, "/caixa-de-entrada?estado=todos");
  check((await page.getByTestId("lista-caixa").innerText()).includes(SUBJECT), "[8] registo não chegou à caixa do chefe do departamento");
  check(!errors.length, `[6] erros: ${errors.join(" | ")}`);
  await context.close();
});

if (passed.some((p) => p.startsWith("6."))) passed.push("8. (incluído no cenário 6)");

await scenario(7, "Outros perfis não registam", async () => {
  for (const user of ["u-sec-ass", "u-chefe-rh", "u-admin-sis", "u-func-ops", "u-adm-af"]) {
    const { context, page } = await open();
    await loginAs(page, user, "/dashboard");
    await go(page, "/protocolo-correspondencias");
    check(!(await page.getByTestId("novo-registo").count()), `[7] ${user} vê «Novo Registo»`);
    await go(page, "/protocolo-correspondencias/novo");
    check(await denied(page), `[7] ${user} acede ao registo`);
    await context.close();
  }
});

/* ------------------------------------------------------------- 9 a 15. Circuito completo */
await scenario(9, "Circuito chefe → administração → PCA, conversa, esclarecimento, chamada, assinatura e bloqueio", async () => {
  const { context, page, errors } = await open();
  await loginAs(page, "u-pca", "/caixa-de-entrada");
  // 9: o documento do circuito chega ao PCA, encaminhado pelo administrador, com a autoria do chefe.
  const item = page.getByTestId("item-caixa").filter({ hasText: "Proposta de reforço do dispositivo" }).first();
  check(await item.count(), "[9] proposta do circuito completo ausente da caixa do PCA");
  await item.click();
  check((await page.getByTestId("campos-item").innerText()).includes("Administrador"), "[9] remetente (Administrador) não identificado");
  check(await page.getByTestId("assinar").count(), "[9] acção «Aprovar e Assinar» ausente");

  // 10: conversa contextual com o responsável.
  await page.getByTestId("conversar-responsavel").click();
  const panel = page.getByTestId("painel-mensagens");
  await panel.waitFor({ timeout: 5000 });
  const ctxText = await panel.getByTestId("chat-contexto").innerText();
  check(/Proposta de reforço/.test(ctxText), "[10] contexto do documento ausente na conversa");
  check(/Elaborado por|Autor/i.test(ctxText), "[10] autor original não identificado na conversa");

  // 11: envio e resposta.
  await panel.getByLabel("Mensagem").fill("Confirme, por favor, o número de vigilantes propostos.");
  await panel.getByLabel("Enviar").click();
  await page.keyboard.press("Escape");
  await switchUser(page, "Chefe de Departamento — Operativo");
  await page.getByTestId("abrir-mensagens").click();
  const p2 = page.getByTestId("painel-mensagens");
  await p2.waitFor({ timeout: 5000 });
  const convItem = p2.locator("[data-conversation]").filter({ hasText: /Confirme, por favor|Proposta de reforço/ }).first();
  await convItem.click();
  await p2.locator("text=Confirme, por favor, o número de vigilantes propostos. >> visible=true").first().waitFor({ timeout: 5000 });
  await p2.getByLabel("Mensagem").fill("Confirmo: 12 vigilantes e duas rondas nocturnas.");
  await p2.getByLabel("Mensagem").press("Enter");

  // 13: chamada (a chamar → recebida → em curso → terminada).
  await p2.getByLabel("Chamada de voz").click();
  check((await page.getByTestId("estado-chamada").innerText()).includes("A chamar"), "[13] estado «A chamar» ausente");
  await page.keyboard.press("Escape");
  await switchUser(page, "Presidente do Conselho de Administração");
  const call = page.getByTestId("chamada");
  await call.waitFor({ timeout: 5000 });
  check((await call.getAttribute("data-state")) === "recebida", "[13] chamada recebida não apresentada ao destinatário");
  await call.getByRole("button", { name: /Atender/ }).click();
  await page.waitForTimeout(1200);
  check(/\d{2}:\d{2}/.test(await page.getByTestId("estado-chamada").innerText()), "[13] duração da chamada não apresentada");
  await call.getByRole("button", { name: /Desligar microfone/ }).click();
  await call.getByRole("button", { name: /Terminar/ }).click();
  await call.waitFor({ state: "detached", timeout: 5000 });

  // 12: ciclo de esclarecimento.
  await go(page, "/documentos/doc-fluxo-a");
  await page.getByTestId("solicitar-esclarecimento").click();
  await page.getByTestId("questao-esclarecimento").fill("Indique a fonte de financiamento do reforço proposto.");
  await page.getByTestId("enviar-esclarecimento").click();
  await page.getByTestId("esclarecimento-pendente").waitFor({ timeout: 5000 });
  check(!(await page.getByTestId("accao-assinar").count()), "[12] assinatura disponível durante o esclarecimento");
  await switchUser(page, "Chefe de Departamento — Operativo");
  await go(page, "/documentos/doc-fluxo-a");
  await page.getByTestId("responder-esclarecimento").click();
  await page.getByTestId("resposta-esclarecimento").fill("Financiamento pela revisão do contrato em vigor, sem impacto adicional.");
  await page.getByTestId("enviar-resposta-esclarecimento").click();
  await page.getByTestId("esclarecimento-respondido").waitFor({ timeout: 5000 });

  // 14: PCA aprova e assina.
  await switchUser(page, "Presidente do Conselho de Administração");
  await go(page, "/documentos/doc-fluxo-a");
  await page.getByTestId("accao-assinar").click();
  await page.getByTestId("seguinte-posicionar").click();
  await page.getByTestId("confirmar-assinatura").click();
  await page.getByTestId("confirmar-e-assinar").click();
  await page.getByText(/assinado com sucesso/i).first().waitFor({ timeout: 10_000 });
  await page.keyboard.press("Escape");

  // 15: documento assinado bloqueado; nenhum utilizador o pode editar.
  await page.waitForTimeout(500);
  check(await page.getByText(/Bloqueado para edição/).count(), "[15] documento assinado sem indicação de bloqueio");
  await switchUser(page, "Chefe de Departamento — Operativo");
  await go(page, "/documentos/doc-fluxo-a");
  await page.getByRole("button", { name: /Mais/ }).click();
  check(!(await page.getByRole("menuitem", { name: /^Editar$/ }).count()), "[15] autor pode editar documento assinado");
  await page.keyboard.press("Escape");

  // Secretariado formaliza despacho e regista a resposta (fim do circuito).
  await switchUser(page, "Secretário Teresa");
  await go(page, "/despachos");
  const f = page.getByTestId("formalizar-despacho").first();
  if (check(await f.count(), "[9] nenhum despacho para formalizar no Secretariado")) {
    await f.click();
    await page.getByRole("button", { name: /^Formalizar$/ }).click();
    await page.getByText(/Formalizado por/).first().waitFor({ timeout: 5000 });
  }
  await go(page, "/protocolo-correspondencias/novo?resposta=cor-fluxo-a");
  await page.getByRole("button", { name: /Seguinte/ }).click();
  await page.getByTestId("confirmar-registo").click();
  await page.getByText(/PROTO\/SAI\//).first().waitFor({ timeout: 10_000 });
  await go(page, "/protocolo-correspondencias/cor-fluxo-a");
  check(/Respondido/.test(await page.locator("main").innerText()), "[9] registo de entrada não ficou «Respondido»");
  check(!errors.length, `[9-15] erros: ${errors.slice(0, 3).join(" | ")}`);
  await context.close();
});
for (const n of [10, 11, 12, 13, 14, 15]) if (!failures.some((f) => f.startsWith(`[${n}]`)) && !failures.some((f) => f.startsWith("[9"))) passed.push(`${n}. (incluído no circuito completo)`);

/* ------------------------------------------------------------- 16. Secretariado e GAT */
await scenario(16, "Permissões do Secretariado e da administração da plataforma", async () => {
  const { context, page } = await open();
  await loginAs(page, "u-admin-sis");
  await go(page, "/configuracoes/utilizadores");
  check(!(await denied(page)), "[16] GAT sem acesso à gestão de utilizadores");
  check(await page.getByTestId("gerir-delegacoes").count(), "[16] gestão de delegações ausente");
  await go(page, "/protocolo-correspondencias");
  check(!(await page.getByTestId("novo-registo").count()), "[16] administração da plataforma vê «Novo Registo»");
  await go(page, "/aprovacoes");
  check(await denied(page), "[16] administração da plataforma acede a aprovações");
  await context.close();
  const s = await open();
  await loginAs(s.page, "u-secretariado");
  await go(s.page, "/configuracoes/utilizadores");
  check(!(await denied(s.page)), "[16] Secretário sem acesso à gestão de utilizadores (delegação de administração)");
  await go(s.page, "/aprovacoes");
  check(!(await s.page.getByRole("button", { name: /^Aprovar/ }).count()), "[16] Secretário com poderes de aprovação");
  await s.context.close();
  const a = await open();
  await loginAs(a.page, "u-sec-ass");
  await go(a.page, "/configuracoes/utilizadores");
  check(await denied(a.page), "[16] Assistente do Secretariado (sem delegação) acede à gestão de utilizadores");
  await a.context.close();
});

/* ------------------------------------------------------------- 17, 18, 19 e 20 */
async function sweep(label, contextOpts, users, routes, theme) {
  for (const user of users) {
    const { context, page, errors } = await open(contextOpts.viewport, contextOpts);
    if (theme) await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await loginAs(page, user, "/dashboard");
    for (const route of routes) {
      errors.length = 0;
      await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 90_000 });
      await page.waitForTimeout(300);
      const h1 = (await page.locator("main h1").first().textContent({ timeout: 5000 }).catch(() => "")) ?? "";
      const text = await page.locator("body").innerText().catch(() => "");
      const bad = text.match(FORBIDDEN);
      if (bad) errors.push(`texto proibido visível: «${bad[0]}»`);
      if (FORBIDDEN.test(await page.title())) errors.push("texto proibido no título");
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push("scroll horizontal na página");
      if (theme === "dark" && !(await page.evaluate(() => document.documentElement.classList.contains("dark")))) errors.push("tema escuro não aplicado");
      if (!h1.trim()) errors.push("página sem título");
      if (errors.length) failures.push(`[${label}] ${user} ${route}: ${errors.slice(0, 2).join(" | ")}`);
    }
    await context.close();
  }
}

await scenario(17, "Menus, botões e rotas por perfil", async () => {
  await sweep("17", { viewport: { width: 1440, height: 900 } }, PROFILES, ROUTES);
  // Cada entrada do menu leva a uma página permitida.
  for (const user of PROFILES) {
    const { context, page } = await open();
    await loginAs(page, user);
    const hrefs = await page.locator("nav[aria-label='Navegação principal'] a[href^='/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    for (const h of hrefs) { await go(page, h); check(!(await denied(page)), `[17] ${user}: entrada de menu ${h} sem acesso`); }
    await context.close();
  }
  // Rotas antigas redireccionam para o módulo unificado.
  const { context, page } = await open();
  await loginAs(page, "u-secretariado");
  for (const [from, to] of [["/protocolo", "tab=entradas"], ["/correspondencias", "/protocolo-correspondencias"], ["/correspondencias/recebidas", "tab=recebidas"], ["/protocolo/entrada", "/protocolo-correspondencias/novo"]]) {
    await page.goto(BASE + from, { waitUntil: "networkidle" });
    check(page.url().includes(to), `[17] redireccionamento ${from} → ${page.url()}`);
  }
  await context.close();
});

/** Ecrã de entrada (sem sessão): sem scroll horizontal, tema aplicado, cinco utilizadores visíveis. */
async function loginScreen(label, contextOpts, theme) {
  const { context, page, errors } = await open(contextOpts.viewport, contextOpts);
  if (theme) await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push("scroll horizontal");
  if (theme && (await page.evaluate(() => document.documentElement.classList.contains("dark"))) !== (theme === "dark")) errors.push(`tema ${theme} não aplicado`);
  if ((await page.locator("[data-user]:visible").count()) !== 5) errors.push("cinco utilizadores não visíveis");
  const bad = (await page.locator("body").innerText()).match(FORBIDDEN);
  if (bad) errors.push(`texto proibido: «${bad[0]}»`);
  if (errors.length) failures.push(`[${label}] login: ${errors.slice(0, 3).join(" | ")}`);
  await context.close();
}

const MAIN = ["/dashboard", "/caixa-de-entrada", "/documentos", "/protocolo-correspondencias", "/aprovacoes", "/processos", "/mensagens", "/organograma", "/documentos/doc-fluxo-a"];
await scenario(18, "Responsividade (portátil, tablet e telemóvel)", async () => {
  await sweep("18-portátil", { viewport: { width: 1280, height: 800 } }, ["u-pca"], MAIN);
  await sweep("18-tablet", { ...devices["iPad (gen 7)"] }, ["u-secretariado"], MAIN);
  await sweep("18-telemóvel", { ...devices["iPhone 13"] }, ["u-pca", "u-chefe-ops"], MAIN);
  await loginScreen("18-portátil", { viewport: { width: 1280, height: 800 } });
  await loginScreen("18-tablet", { ...devices["iPad (gen 7)"] });
  await loginScreen("18-telemóvel", { ...devices["iPhone 13"] });
});

await scenario(19, "Tema claro e escuro", async () => {
  await sweep("19-escuro", { viewport: { width: 1440, height: 900 } }, ["u-pca", "u-secretariado"], MAIN, "dark");
  await sweep("19-claro", { viewport: { width: 1440, height: 900 } }, ["u-chefe-rh"], MAIN, "light");
  await loginScreen("19-escuro", { viewport: { width: 1440, height: 900 } }, "dark");
  await loginScreen("19-claro", { viewport: { width: 1440, height: 900 } }, "light");
  await loginScreen("19-escuro-telemóvel", { ...devices["iPhone 13"] }, "dark");
});

await scenario(20, "Sem erros de consola nem ligações quebradas", async () => {
  const { context, page, errors } = await open();
  await loginAs(page, "u-pca");
  const seen = new Set();
  for (const r of ["/dashboard", "/caixa-de-entrada", "/protocolo-correspondencias", "/aprovacoes", "/despachos", "/processos", "/relatorios"]) {
    await page.goto(BASE + r, { waitUntil: "networkidle" });
    const links = await page.locator("main a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    links.forEach((l) => seen.add(l.split("#")[0]));
  }
  // Ligações internas: nenhuma pode conduzir a «não encontrado».
  for (const l of seen) {
    await page.goto(BASE + l, { waitUntil: "networkidle" });
    const t = await page.locator("h1").first().innerText().catch(() => "");
    check(!/não encontrad/i.test(t), `[20] ligação quebrada: ${l}`);
  }
  const list = [...seen].slice(0, 120);
  for (const href of list) {
    const res = await page.request.get(BASE + href);
    check(res.status() < 400, `[20] ligação quebrada ${href} (${res.status()})`);
  }
  check(!errors.length, `[20] erros de consola: ${errors.slice(0, 3).join(" | ")}`);
  await context.close();
});

await browser.close();
console.log("\n");
console.log(`Cenários concluídos: ${passed.length}`);
passed.forEach((p) => console.log(`  ✓ ${p}`));
if (failures.length) {
  console.error(`\nFalhas (${failures.length}):\n` + failures.join("\n"));
  process.exit(1);
}
console.log("\nTestes de ponta a ponta concluídos sem falhas.");
process.exit(0);
