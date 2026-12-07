import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const load = () => {
  const path = require.resolve("../../ecosystem.config.cjs");
  delete require.cache[path];
  return require(path) as { apps: { name: string; args: string[]; script: string; env: Record<string, string> }[] };
};
const saved = { PORT: process.env.PORT, APP_HOST: process.env.APP_HOST };
afterEach(() => {
  for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
});

describe("configuração PM2 (ecosystem.config.cjs)", () => {
  it("processo alfa5-demo em produção na porta 3015 por omissão, sem argumentos duplicados", () => {
    delete process.env.PORT;
    delete process.env.APP_HOST;
    const app = load().apps.find((a) => a.name === "alfa5-demo")!;
    expect(app.env.NODE_ENV).toBe("production");
    expect(app.script).toMatch(/next[\\/]dist[\\/]bin[\\/]next$/);
    expect(app.args.filter((a) => a === "--port")).toHaveLength(1);
    expect(app.args.filter((a) => a === "--hostname")).toHaveLength(1);
    expect(app.args).toEqual(["start", "--hostname", "127.0.0.1", "--port", "3015"]);
  });

  it("respeita PORT e APP_HOST do ambiente", () => {
    process.env.PORT = "3016";
    process.env.APP_HOST = "127.0.0.2";
    const app = load().apps[0];
    expect(app.args).toEqual(["start", "--hostname", "127.0.0.2", "--port", "3016"]);
    expect(app.env.PORT).toBe("3016");
    expect(app.env.APP_HOST).toBe("127.0.0.2");
  });

  it("rejeita portas inválidas", () => {
    process.env.PORT = "80";
    expect(() => load()).toThrow(/PORT inválida/);
  });
});
