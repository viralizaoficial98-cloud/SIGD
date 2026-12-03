/* Teste de fumo de ponta a ponta (Playwright).
   Pré-requisito: aplicação a correr (npm run dev ou npm run build && npm start).
   Utilização: BASE_URL=http://localhost:3000 node scripts/e2e-smoke.mjs
   Percorre as rotas principais com vários perfis, em desktop e mobile,
   e falha se houver erros de execução, páginas em branco, texto proibido
   (SIGD, demonstração, protótipo) ou scroll horizontal. Verifica ainda a
   identidade, a navegação por perfil e o fluxo «Aprovar e Assinar». */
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

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROUTES = [
  "/dashboard", "/minha-area", "/meus-documentos", "/meu-perfil", "/caixa-de-entrada", "/notificacoes", "/documentos", "/documentos/novo", "/documentos/modelos", "/documentos/favoritos",
  "/protocolo", "/protocolo/entrada", "/protocolo/saida", "/correspondencias", "/correspondencias/recebidas", "/correspondencias/expedidas", "/arquivo",
  "/processos", "/processos/novo", "/processos/workflows", "/aprovacoes", "/despachos", "/tarefas", "/calendario", "/contratos", "/reunioes", "/actas",
  "/comunicacao", "/organograma", "/departamentos", "/funcionarios", "/produtividade", "/relatorios", "/auditoria", "/configuracoes",
  "/configuracoes/utilizadores", "/configuracoes/perfis", "/configuracoes/permissoes", "/configuracoes/departamentos", "/configuracoes/workflows", "/configuracoes/modelos",
];
const PROFILES = ["u-pca", "u-chefe-rh", "u-func-ops", "u-admin-sis"];
const IGNORED = [/favicon/i, /Download the React DevTools/i];
/* Termos que não podem aparecer em texto visível. */
const FORBIDDEN = /SIGD|demonstra[cç][aã]o|\bdemo\b|prot[oó]tipo|simulad[oa]/i;

const failures = [];
const browser = await chromium.launch();

async function run(label, contextOpts, users, routes) {
  for (const user of users) {
    const context = await browser.newContext(contextOpts);
    const page = await context.newPage();
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !IGNORED.some((r) => r.test(m.text()))) errors.push(m.text()); });
    await page.goto(`${BASE}/login`);
    await page.evaluate((id) => sessionStorage.setItem("alfa5-sigd-sessao", JSON.stringify({ state: { userId: id, remember: true, sidebarCollapsed: false }, version: 0 })), user);
    for (const route of routes) {
      errors = [];
      await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 90_000 });
      await page.waitForTimeout(400);
      const h1 = (await page.locator("main h1").first().textContent({ timeout: 5000 }).catch(() => "")) ?? "";
      const text = await page.locator("body").innerText().catch(() => "");
      const bad = text.match(FORBIDDEN);
      if (bad) errors.push(`texto proibido visível: «${bad[0]}»`);
      const title = await page.title();
      if (FORBIDDEN.test(title)) errors.push(`texto proibido no título: «${title}»`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) errors.push("scroll horizontal na página");
      const status = !h1.trim() ? "SEM TÍTULO" : errors.length ? "ERRO" : "ok";
      if (status !== "ok") failures.push(`[${label}] ${user} ${route}: ${status} ${errors.slice(0, 2).join(" | ")}`);
      process.stdout.write(status === "ok" ? "." : "F");
    }
    await context.close();
  }
}

const login = async (page, id) => {
  await page.goto(`${BASE}/login`);
  await page.evaluate((u) => sessionStorage.setItem("alfa5-sigd-sessao", JSON.stringify({ state: { userId: u, remember: true, sidebarCollapsed: false }, version: 0 })), id);
};
const check = (cond, msg) => { if (!cond) failures.push(msg); };

// Identidade e navegação: logótipo, menu simplificado e visão geral por perfil.
async function identityAndNavigation() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  check(await page.locator("img[src*='alfa5-logo']").count(), "[identidade] logótipo original ausente no login");
  check(/plataforma de gestão documental/i.test(await page.locator("body").innerText()), "[identidade] subtítulo do login em falta");
  await login(page, "u-pca");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  for (const id of ["saudacao", "kpis", "accoes-rapidas", "documentos-atencao", "novo-documento", "alternar-utilizador"]) check(await page.getByTestId(id).count(), `[visão geral] elemento «${id}» em falta`);
  const nav = await page.locator("nav[aria-label='Navegação principal']").first().innerText();
  for (const label of ["Visão Geral", "Caixa de Entrada", "Meus Documentos", "Documentos", "Protocolo", "Processos", "Arquivo Digital", "Organograma", "Relatórios"]) check(nav.includes(label), `[navegação] «${label}» em falta`);
  for (const label of ["Contratos", "Reuniões", "Tarefas", "Calendário", "Produtividade", "Auditoria"]) check(!nav.includes(label), `[navegação] «${label}» não devia estar no menu principal`);
  await login(page, "u-admin-sis");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  const navAdmin = await page.locator("nav[aria-label='Navegação principal']").first().innerText();
  check(!navAdmin.includes("Gestão documental") && !navAdmin.includes("Arquivo Digital"), "[navegação] Administrador de Sistema vê a gestão documental");
  check(!(await page.getByTestId("novo-documento").count()), "[navegação] Administrador de Sistema vê «Novo Documento»");
  await page.goto(`${BASE}/configuracoes`, { waitUntil: "networkidle" });
  check(await page.getByTestId("repor-dados").count(), "[configurações] «Repor dados iniciais» em falta na área técnica");
  await context.close();
}

// Minha Assinatura: desenhar na tela e carregar um ficheiro PNG (utilizador sem assinatura registada).
async function profileSignature() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page, "u-func-ops");
  await page.goto(`${BASE}/meu-perfil?seccao=assinatura`, { waitUntil: "networkidle" });
  check(!(await page.getByTestId("minha-assinatura").count()), "[perfil] utilizador sem assinatura já apresenta uma assinatura");
  const canvas = page.getByTestId("signature-canvas");
  const c = await canvas.boundingBox();
  await page.mouse.move(c.x + 40, c.y + c.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + 40 + i * 25, c.y + c.height / 2 + (i % 2 ? -25 : 25), { steps: 3 });
  await page.mouse.up();
  await page.getByTestId("confirmar-desenho").click();
  await page.getByTestId("minha-assinatura").waitFor({ timeout: 5000 }).catch(() => failures.push("[perfil] assinatura desenhada não ficou registada"));
  // Substituir por um ficheiro carregado (PNG gerado no navegador).
  await page.getByRole("button", { name: /Substituir/ }).click();
  await page.getByRole("tab", { name: /Carregar Ficheiro/ }).click();
  const png = await page.evaluate(() => {
    const cv = document.createElement("canvas"); cv.width = 400; cv.height = 140;
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 140);
    g.strokeStyle = "#1a2b6d"; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 100); g.bezierCurveTo(120, 10, 200, 130, 370, 40); g.stroke();
    return cv.toDataURL("image/png").split(",")[1];
  });
  await page.getByTestId("signature-file").setInputFiles({ name: "assinatura.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.getByTestId("confirmar-carregamento").click();
  await page.getByTestId("minha-assinatura").waitFor({ timeout: 5000 }).catch(() => failures.push("[perfil] assinatura carregada não ficou registada"));
  check(await page.getByText(/Carregada em/).count(), "[perfil] origem «Carregada» não apresentada");
  check(!errors.length, `[perfil] erros: ${errors.join(" | ")}`);
  await context.close();
}

// Fluxo de assinatura: Adm. AF aprova e assina, posiciona a assinatura e confirma; o PCA recebe a etapa seguinte.
async function signatureFlow() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page, "u-adm-af");
  await page.goto(`${BASE}/aprovacoes`, { waitUntil: "networkidle" });
  const btn = page.getByRole("button", { name: "Aprovar e Assinar" }).first();
  if (!(await btn.count())) { failures.push("[assinatura] botão «Aprovar e Assinar» não encontrado"); await context.close(); return; }
  await btn.click();
  await page.getByTestId("seguinte-posicionar").click();
  await page.getByTestId("posicao-personalizada").click();
  const box = page.getByTestId("signature-placement");
  await box.scrollIntoViewIfNeeded();
  const b = await box.boundingBox();
  await page.mouse.move(b.x + 20, b.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x - 80, b.y - 120, { steps: 6 });
  await page.mouse.up();
  check(await page.getByTestId("approve-sign-dialog").count(), "[assinatura] o diálogo fechou ao arrastar a assinatura");
  check(await page.getByTestId("confirmar-e-assinar").isDisabled(), "[assinatura] permite assinar sem confirmação expressa");
  await page.getByTestId("confirmar-assinatura").click();
  await page.getByTestId("confirmar-e-assinar").click();
  await page.getByText(/assinado com sucesso/).waitFor({ timeout: 10_000 }).catch(() => failures.push("[assinatura] confirmação de sucesso não apresentada"));
  check(!errors.length, `[assinatura] erros: ${errors.join(" | ")}`);
  await context.close();

  // O PCA tem documentos à espera da sua assinatura e vê a acção principal «Assinar».
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p2 = await ctx2.newPage();
  await login(p2, "u-pca");
  await p2.goto(`${BASE}/aprovacoes`, { waitUntil: "networkidle" });
  const card = p2.getByTestId("aguardam-assinatura");
  if (!(await card.count())) failures.push("[assinatura] PCA sem a lista «Aguardam a sua assinatura»");
  else {
    await card.getByRole("link").first().click();
    await p2.waitForURL(/\/documentos\//);
    await p2.waitForLoadState("networkidle");
    check(await p2.getByTestId("accao-assinar").count(), "[assinatura] acção principal «Assinar» em falta");
    await p2.getByTestId("tab-assinaturas").click();
    check(await p2.getByTestId("painel-assinaturas").count(), "[assinatura] separador «Assinaturas» sem painel");
  }
  await ctx2.close();
}

await run("desktop", { viewport: { width: 1440, height: 900 } }, PROFILES, ROUTES);
const MAIN = ["/dashboard", "/caixa-de-entrada", "/meus-documentos", "/documentos", "/documentos/novo", "/aprovacoes", "/processos", "/organograma", "/meu-perfil"];
await run("portátil", { viewport: { width: 1280, height: 800 } }, ["u-pca"], MAIN);
await run("tablet", { ...devices["iPad (gen 7)"] }, ["u-chefe-rh"], MAIN);
await run("mobile", { ...devices["iPhone 13"] }, ["u-pca", "u-func-ops"], MAIN);
await identityAndNavigation();
await profileSignature();
await signatureFlow();
await browser.close();

console.log("\n");
if (failures.length) {
  console.error(`Falhas (${failures.length}):\n` + failures.join("\n"));
  process.exit(1);
}
console.log("Teste de fumo concluído sem falhas.");
process.exit(0);
