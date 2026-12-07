/* Configuração PM2 — ALFA 5 Gestão Documental (Next.js em produção).

   Utilização (no directório da aplicação, depois de `npm ci && npm run build`):
     pm2 start ecosystem.config.cjs --only alfa5-demo                      # primeira execução
     pm2 reload ecosystem.config.cjs --only alfa5-demo --update-env        # após nova compilação ou alteração do .env
     pm2 logs alfa5-demo                                                   # registos apenas desta aplicação

   Importante: para aplicar uma nova porta é necessário recarregar a partir
   deste ficheiro (como acima); `pm2 reload alfa5-demo` mantém os argumentos
   anteriores. Nunca usar comandos com "all" (restart/reload/stop/delete all)
   nem `pm2 kill`/`pm2 update`: afectariam as outras aplicações do servidor.

   A porta e o endereço de escuta vêm, por ordem de prioridade:
     1. das variáveis de ambiente da shell (PORT, APP_HOST);
     2. do ficheiro .env no directório da aplicação (ver .env.example);
     3. dos valores por omissão: 3015 e 127.0.0.1.

   Nota: não se usa a variável HOSTNAME, porque a shell a define com o nome
   da máquina e faria o Next.js escutar numa interface pública.

   Os argumentos --hostname e --port são indicados uma única vez: o PM2 executa
   directamente o binário do Next.js (e não `npm start`, cujo script já inclui
   esses argumentos), pelo que não há duplicação. Ver startArgs() e o teste
   src/config/ecosystem.test.ts. */
const fs = require("node:fs");
const path = require("node:path");

function readDotEnv(file) {
  const out = {};
  try {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
      if (m && !line.trim().startsWith("#")) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  } catch {
    /* sem .env: usar valores por omissão */
  }
  return out;
}

const dotenv = readDotEnv(path.join(__dirname, ".env"));
const PORT = Number(process.env.PORT || dotenv.PORT || 3015);
const HOST = process.env.APP_HOST || dotenv.APP_HOST || "127.0.0.1";

if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) {
  throw new Error(`PORT inválida: ${PORT}. Indique uma porta entre 1024 e 65535.`);
}

/** Argumentos do `next start`, sem duplicação de --hostname/--port. */
function startArgs(host, port) {
  return ["start", "--hostname", host, "--port", String(port)];
}

module.exports = {
  apps: [
    {
      name: "alfa5-demo",
      cwd: __dirname,
      script: path.join(__dirname, "node_modules", "next", "dist", "bin", "next"),
      args: startArgs(HOST, PORT),
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: "10s",
      restart_delay: 3000,
      max_memory_restart: "768M",
      kill_timeout: 5000,
      time: true,
      env: {
        NODE_ENV: "production",
        PORT: String(PORT),
        APP_HOST: HOST,
        NEXT_TELEMETRY_DISABLED: dotenv.NEXT_TELEMETRY_DISABLED || "1",
      },
    },
  ],
};
