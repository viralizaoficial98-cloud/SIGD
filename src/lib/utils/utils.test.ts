import { describe, expect, it } from "vitest";
import { deadlineLabel, deadlineState, formatDate, formatTime, fromInputDate, toInputDate } from "./dates";
import { formatCompactKz, formatKz, normalize, stripHtml } from "./format";
import { toCsv } from "./download";

describe("formatação regional (Angola)", () => {
  it("datas em DD/MM/AAAA no fuso de Luanda", () => {
    // 23:30 UTC corresponde a 00:30 do dia seguinte em Luanda (UTC+1).
    expect(formatDate("2026-03-14T23:30:00Z")).toBe("15/03/2026");
    expect(formatDate(null)).toBe("—");
  });
  it("horas em formato de 24 horas", () => {
    expect(formatTime("2026-03-14T14:05:00Z")).toBe("15:05");
  });
  it("valores em Kwanza", () => {
    expect(formatKz(1250000).replace(/\s/g, " ")).toMatch(/^1.250.000 Kz$/);
    expect(formatCompactKz(2_500_000)).toBe("2,5 M Kz");
  });
  it("estados de prazo", () => {
    const now = new Date("2026-12-02T10:00:00");
    expect(deadlineState("2026-11-30T10:00:00", now)).toBe("atrasado");
    expect(deadlineState("2026-12-02T18:00:00", now)).toBe("hoje");
    expect(deadlineState("2026-12-04T10:00:00", now)).toBe("proximo");
    expect(deadlineState("2026-12-20T10:00:00", now)).toBe("no_prazo");
    expect(deadlineState("2026-11-01T10:00:00", now, true)).toBe("sem_prazo");
    expect(deadlineLabel("2026-11-29T10:00:00", now)).toBe("Atrasado 3 dias");
  });
  it("conversão de campos de data", () => {
    expect(toInputDate(fromInputDate("2026-07-09"))).toBe("2026-07-09");
  });
});

describe("texto e exportação", () => {
  it("normaliza acentos para pesquisa", () => {
    expect(normalize("Gestão de Correspondência")).toBe("gestao de correspondencia");
  });
  it("remove HTML", () => {
    expect(stripHtml("<p>Olá <strong>mundo</strong></p>").trim()).toBe("Olá mundo");
  });
  it("gera CSV com separador ; e aspas escapadas", () => {
    const csv = toCsv([{ Nome: 'Ofício "A"', Total: 3 }]);
    expect(csv).toContain("Nome;Total");
    expect(csv).toContain('"Ofício ""A"""');
  });
});
