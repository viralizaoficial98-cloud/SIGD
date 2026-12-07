import type { Employee, OrganizationalUnit, RoleId } from "@/types";
import type { Rng } from "@/lib/utils/random";

/* Todos os nomes, números e contactos são FICTÍCIOS. */

export const FIRST_M = ["António", "Manuel", "João", "Pedro", "Francisco", "Domingos", "Afonso", "Simão", "Mateus", "Luís", "Bernardo", "Carlos", "Miguel", "Paulo", "Alberto", "Celestino", "Edson", "Wilson", "Délcio", "Osvaldo", "Hélio", "Adilson", "Claudino", "Faustino", "Inácio", "Jacinto", "Valdemar", "Agostinho", "Eduardo", "Leonel"];
export const FIRST_F = ["Maria", "Ana", "Joana", "Luísa", "Madalena", "Graça", "Filomena", "Lúcia", "Cristina", "Helena", "Sónia", "Neusa", "Elsa", "Edna", "Djamila", "Wanda", "Nádia", "Vânia", "Mariana", "Benvinda", "Conceição", "Albertina", "Judite", "Domingas", "Florinda", "Antónia", "Laurinda", "Teresa", "Sílvia", "Engrácia"];
export const SURNAMES = ["Santos", "Silva", "Fernandes", "Kiala", "Mbala", "Ngola", "Tavares", "Lopes", "Pires", "Neto", "Mendes", "Sambo", "Gaspar", "Bento", "Mateus", "Correia", "Matos", "Dias", "Neves", "Faria", "Ramos", "Lourenço", "Sebastião", "Chipenda", "Katumbela", "Massanga", "Tomás", "Sapalo", "Kussumua", "Muhongo", "Cahango", "Ventura", "Mavinga", "Calueto", "Cassule", "Jamba", "Ndongala", "Kiluanje", "Tchitombi", "Upale", "Capemba", "Hossi", "Cativa", "Lussati", "Chilala"];

interface KeyPerson {
  id: string;
  name: string;
  position: string;
  unitId: string;
  roleId: RoleId;
  headOf?: string;
  supervisorId: string | null;
}

/** Pessoas-chave (inclui as contas do modo de demonstração). */
export const KEY_PEOPLE: KeyPerson[] = [
  { id: "emp-pca", name: "Augusto Manuel Fernandes", position: "Presidente do Conselho de Administração", unitId: "pca", roleId: "pca", headOf: "pca", supervisorId: null },
  { id: "emp-sec", name: "Teresa Kiala Domingos", position: "Secretária Executiva", unitId: "sec", roleId: "secretariado", headOf: "sec", supervisorId: "emp-pca" },
  { id: "emp-sec-ass", name: "Graça Muhongo Tavares", position: "Assistente Administrativa do Secretariado", unitId: "sec", roleId: "secretariado", supervisorId: "emp-sec" },
  { id: "emp-gat", name: "Paulo Sebastião Neto", position: "Coordenador do Gabinete de Apoio Técnico", unitId: "gat", roleId: "chefe_dep", headOf: "gat", supervisorId: "emp-pca" },
  { id: "emp-jur", name: "Luzia Mbala Correia", position: "Assessora Jurídica", unitId: "jur", roleId: "chefe_dep", headOf: "jur", supervisorId: "emp-gat" },
  { id: "emp-aud", name: "Hélder Cassoma Tavares", position: "Auditor Interno Chefe", unitId: "aud", roleId: "auditor", headOf: "aud", supervisorId: "emp-gat" },
  { id: "emp-hsst", name: "Marta Ngola Pires", position: "Responsável de HSST", unitId: "hsst", roleId: "chefe_dep", headOf: "hsst", supervisorId: "emp-gat" },
  { id: "emp-ti", name: "Nelson Kapinga Lopes", position: "Responsável de Tecnologias de Informação", unitId: "ti", roleId: "apoio_tecnico", headOf: "ti", supervisorId: "emp-gat" },
  { id: "emp-ai1", name: "Joaquim Bento Lukamba", position: "Administrador Independente", unitId: "ai", roleId: "admin_indep", headOf: "ai", supervisorId: "emp-pca" },
  { id: "emp-ai2", name: "Esperança Nzinga Matos", position: "Administradora Independente", unitId: "ai", roleId: "admin_indep", supervisorId: "emp-pca" },
  { id: "emp-adm-af", name: "Isabel Cristina Sambo", position: "Administradora de Administração e Finanças", unitId: "af", roleId: "admin_af", headOf: "af", supervisorId: "emp-pca" },
  { id: "emp-adm-ao", name: "Rui Alberto Cangombe", position: "Administrador da Área Operativa", unitId: "ao", roleId: "admin_op", headOf: "ao", supervisorId: "emp-pca" },

  { id: "emp-fin", name: "Manuel Kiluange Dias", position: "Chefe do Departamento de Contabilidade e Finanças", unitId: "fin", roleId: "chefe_dep", headOf: "fin", supervisorId: "emp-adm-af" },
  { id: "emp-rh", name: "Rosa Maria Quissanga", position: "Chefe do Departamento de Recursos Humanos", unitId: "rh", roleId: "chefe_dep", headOf: "rh", supervisorId: "emp-adm-af" },
  { id: "emp-pat", name: "Domingos Tchipa Neves", position: "Chefe do Departamento de Património e Serviços Gerais", unitId: "pat", roleId: "chefe_dep", headOf: "pat", supervisorId: "emp-adm-af" },
  { id: "emp-com", name: "Celeste Ndala Faria", position: "Chefe do Departamento Comercial", unitId: "com", roleId: "chefe_dep", headOf: "com", supervisorId: "emp-adm-af" },
  { id: "emp-ops", name: "Adriano Muteka Silva", position: "Chefe do Departamento Operativo e Asseguramento Técnico", unitId: "ops", roleId: "chefe_dep", headOf: "ops", supervisorId: "emp-adm-ao" },
  { id: "emp-tva", name: "Victor Kalunga Ramos", position: "Chefe do Departamento de Transporte de Valores e Centralização de Alarmes", unitId: "tva", roleId: "chefe_dep", headOf: "tva", supervisorId: "emp-adm-ao" },
  { id: "emp-cenf", name: "Fernando Chissola Gaspar", position: "Director do CENFORSEG", unitId: "cenf", roleId: "chefe_dep", headOf: "cenf", supervisorId: "emp-adm-ao" },

  { id: "emp-cmp", name: "Ana Paula Cambuta", position: "Chefe da Secção de Compras de Bens e Serviços", unitId: "cmp", roleId: "chefe_sec", headOf: "cmp", supervisorId: "emp-pat" },
  { id: "emp-min-tec", name: "Jorge Tomás Kiambata", position: "Técnico Operativo — Área Mineira", unitId: "min", roleId: "funcionario", supervisorId: null },
  { id: "emp-mkt-tec", name: "Yolanda Sofia Mendes", position: "Técnica de Marketing e Vendas", unitId: "mkt", roleId: "funcionario", supervisorId: null },
];

const POSITIONS: Record<string, string[]> = {
  sec: ["Assistente Administrativa", "Técnica de Protocolo", "Recepcionista"],
  gat: ["Técnico Superior"],
  jur: ["Jurista", "Técnico Jurídico"],
  aud: ["Auditor Interno", "Técnico de Controlo Interno"],
  hsst: ["Técnico de HSST", "Inspector de Segurança"],
  ti: ["Técnico de Sistemas", "Técnico de Suporte", "Analista de Redes"],
  cont: ["Técnico de Contabilidade", "Contabilista"],
  fins: ["Tesoureiro", "Técnico Financeiro"],
  plan: ["Analista de Planeamento", "Técnico de Orçamento"],
  sal: ["Técnico de Processamento Salarial", "Técnico de Avaliação"],
  pes: ["Técnico de Recursos Humanos", "Técnico de Recrutamento"],
  pasf: ["Técnico de Formação", "Assistente Social"],
  sgp: ["Técnico de Património", "Fiel de Armazém", "Técnico de Manutenção"],
  cmp: ["Técnico de Compras", "Técnico de Aprovisionamento"],
  fact: ["Técnico de Facturação", "Gestor de Cobranças"],
  mkt: ["Gestor Comercial", "Técnico de Marketing"],
  min: ["Supervisor de Segurança", "Técnico Operativo", "Coordenador de Posto"],
  lda: ["Supervisor de Segurança", "Técnico Operativo", "Coordenador de Posto"],
  scop: ["Operador de Sala Central", "Coordenador de Turno"],
  log: ["Técnico de Logística", "Gestor de Frota", "Fiel de Armazém"],
  tv: ["Técnico de Planeamento de Valores", "Supervisor de Operações"],
  cal: ["Operador de Central de Alarmes", "Técnico de Sistemas de Alarme"],
  gie: ["Técnico de Gestão de Efectivos", "Coordenador de Instalação"],
  apf: ["Formador", "Técnico de Apoio à Formação"],
};

const SECTION_HEAD_TITLE = (u: OrganizationalUnit) => `Chefe da Secção de ${u.shortName}`;

/** Número de funcionários adicionais por unidade (ponderação). */
const WEIGHTS: Record<string, number> = {
  sec: 2, jur: 2, aud: 2, hsst: 2, ti: 3, cont: 3, fins: 2, plan: 2, sal: 3, pes: 3, pasf: 2, sgp: 3, cmp: 2, fact: 3, mkt: 2,
  min: 6, lda: 6, scop: 4, log: 4, tv: 3, cal: 3, gie: 3, apf: 2,
};

function initials(name: string) {
  const p = name.split(" ");
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function emailOf(name: string, used: Set<string>) {
  const p = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(" ");
  let base = `${p[0]}.${p[p.length - 1]}`;
  let i = 2;
  while (used.has(base)) base = `${p[0]}.${p[p.length - 1]}${i++}`;
  used.add(base);
  return `${base}@alfa5.local`;
}

export function generateEmployees(rng: Rng, units: OrganizationalUnit[], now: Date, total = 100): Employee[] {
  const usedEmails = new Set<string>();
  const usedNames = new Set<string>();
  const employees: Employee[] = [];
  let seq = 1;

  const make = (p: Omit<Employee, "number" | "initials" | "email" | "phone" | "admissionDate" | "status" | "avatarHue">, years = rng.int(1, 14)): Employee => {
    usedNames.add(p.name);
    const admission = new Date(now.getFullYear() - years, rng.int(0, 11), rng.int(1, 28));
    return {
      ...p,
      number: `A5-${String(seq++).padStart(4, "0")}`,
      initials: initials(p.name),
      email: emailOf(p.name, usedEmails),
      phone: `+244 9${rng.int(20, 49)} 000 ${String(rng.int(100, 999))}`,
      admissionDate: admission.toISOString(),
      status: "activo",
      avatarHue: rng.int(120, 170),
    };
  };

  const randomName = () => {
    for (let i = 0; i < 50; i++) {
      const female = rng.chance(0.45);
      const first = rng.pick(female ? FIRST_F : FIRST_M);
      const s1 = rng.pick(SURNAMES);
      let s2 = rng.pick(SURNAMES);
      if (s2 === s1) s2 = rng.pick(SURNAMES);
      const name = `${first} ${s1} ${s2}`;
      if (!usedNames.has(name)) return name;
    }
    return `Colaborador ${seq}`;
  };

  for (const k of KEY_PEOPLE) {
    employees.push(make({ id: k.id, name: k.name, position: k.position, unitId: k.unitId, roleId: k.roleId, supervisorId: k.supervisorId }, rng.int(5, 16)));
  }

  const headOf = (unitId: string) => {
    const k = KEY_PEOPLE.find((x) => x.headOf === unitId);
    return k?.id ?? employees.find((e) => e.id === `emp-head-${unitId}`)?.id ?? null;
  };

  // Chefes de secção em falta
  for (const u of units.filter((x) => x.kind === "seccao")) {
    if (KEY_PEOPLE.some((k) => k.headOf === u.id)) continue;
    employees.push(make({ id: `emp-head-${u.id}`, name: randomName(), position: SECTION_HEAD_TITLE(u), unitId: u.id, roleId: "chefe_sec", supervisorId: headOf(u.parentId!) }));
  }

  // Supervisores dos funcionários-chave da demonstração
  for (const e of employees) {
    if (e.supervisorId === null && e.id !== "emp-pca") e.supervisorId = headOf(e.unitId);
  }

  // Restantes funcionários
  const pool = Object.entries(WEIGHTS).flatMap(([unitId, w]) => Array(w).fill(unitId) as string[]);
  let idx = 0;
  while (employees.length < total) {
    const unitId = pool[idx % pool.length];
    idx += 1;
    const unit = units.find((u) => u.id === unitId)!;
    const supervisor = headOf(unitId) ?? headOf(unit.parentId!) ;
    const status = rng.weighted([["activo", 90], ["ferias", 6], ["licenca", 3], ["inactivo", 1]] as const);
    const e = make({ id: `emp-${String(employees.length + 1).padStart(3, "0")}`, name: randomName(), position: rng.pick(POSITIONS[unitId] ?? ["Técnico"]), unitId, roleId: "funcionario", supervisorId: supervisor });
    e.status = status;
    employees.push(e);
  }

  return employees;
}

export function assignUnitHeads(units: OrganizationalUnit[], employees: Employee[]): OrganizationalUnit[] {
  return units.map((u) => {
    const key = KEY_PEOPLE.find((k) => k.headOf === u.id);
    const id = key?.id ?? employees.find((e) => e.id === `emp-head-${u.id}`)?.id ?? null;
    return { ...u, headId: id };
  });
}
