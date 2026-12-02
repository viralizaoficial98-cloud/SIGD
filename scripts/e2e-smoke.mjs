/* Teste de fumo de ponta a ponta (Playwright).
   Pré-requisito: aplicação a correr (npm run dev ou npm run build && npm start).
   Utilização: BASE_URL=http://localhost:3000 node scripts/e2e-smoke.mjs
   Percorre as rotas principais com vários perfis, em desktop e mobile,
   e falha se houver erros de execução ou páginas em branco. */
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
  "/dashboard", "/minha-area", "/caixa-de-entrada", "/notificacoes", "/documentos", "/documentos/novo", "/documentos/modelos", "/documentos/favoritos",
  "/protocolo", "/protocolo/entrada", "/protocolo/saida", "/correspondencias", "/correspondencias/recebidas", "/correspondencias/expedidas", "/arquivo",
  "/processos", "/processos/novo", "/processos/workflows", "/aprovacoes", "/despachos", "/tarefas", "/calendario", "/contratos", "/reunioes", "/actas",
  "/comunicacao", "/organograma", "/departamentos", "/funcionarios", "/produtividade", "/relatorios", "/auditoria", "/configuracoes",
  "/configuracoes/utilizadores", "/configuracoes/perfis", "/configuracoes/permissoes", "/configuracoes/departamentos", "/configuracoes/workflows", "/configuracoes/modelos",
];
const PROFILES = ["u-pca", "u-chefe-rh", "u-func-ops", "u-admin-sis"];
const IGNORED = [/favicon/i, /Download the React DevTools/i];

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
      const status = !h1.trim() ? "SEM TÍTULO" : errors.length ? "ERRO" : "ok";
      if (status !== "ok") failures.push(`[${label}] ${user} ${route}: ${status} ${errors.slice(0, 2).join(" | ")}`);
      process.stdout.write(status === "ok" ? "." : "F");
    }
    await context.close();
  }
}

// Fluxo funcional: o PCA abre uma aprovação pendente e encontra a acção de decisão.
async function approvalFlow() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/login`);
  await page.evaluate(() => sessionStorage.setItem("alfa5-sigd-sessao", JSON.stringify({ state: { userId: "u-pca", remember: true, sidebarCollapsed: false }, version: 0 })));
  await page.goto(`${BASE}/aprovacoes`, { waitUntil: "networkidle" });
  const first = page.locator("a[href^='/documentos/doc-']").first();
  if (!(await first.count())) failures.push("[fluxo] sem aprovações pendentes para o PCA");
  else {
    await first.click();
    await page.waitForURL(/\/documentos\//);
    await page.waitForLoadState("networkidle");
    const decide = await page.getByRole("button", { name: /Decidir/ }).count();
    if (!decide) failures.push("[fluxo] acção «Decidir» não encontrada no documento pendente");
  }
  await context.close();
}

await run("desktop", { viewport: { width: 1440, height: 900 } }, PROFILES, ROUTES);
await run("mobile", { ...devices["iPhone 13"] }, ["u-pca"], ["/dashboard", "/documentos", "/processos", "/organograma", "/tarefas", "/caixa-de-entrada"]);
await approvalFlow();
await browser.close();

console.log("\n");
if (failures.length) {
  console.error(`Falhas (${failures.length}):\n` + failures.join("\n"));
  process.exit(1);
}
console.log("Teste de fumo concluído sem falhas.");
process.exit(0);
