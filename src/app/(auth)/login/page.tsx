"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, BriefcaseBusiness, Check, Crown, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, NotebookPen, UserRound, UsersRound } from "lucide-react";
import { BRAND } from "@/config/brand";
import { DELEGATIONS, LOGIN_GROUPS, loginGroupOf, type LoginGroupId } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { Alfa5Logo } from "@/components/common/brand";
import { LoginArtwork } from "@/components/layout/login-artwork";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { loginSchema, type LoginValues } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils/cn";
import { mutate, useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import { pushAudit } from "@/services/mock/effects";

const GROUP_ICON: Record<LoginGroupId, React.ComponentType<{ className?: string }>> = {
  pca: Crown,
  secretariado_gat: NotebookPen,
  executivo: BriefcaseBusiness,
  chefia: UsersRound,
  tecnico: UserRound,
};

export default function LoginPage() {
  const router = useRouter();
  const users = useData((s) => s.users);
  const employees = useData((s) => s.employees);
  const login = useSession((s) => s.login);
  const [show, setShow] = React.useState(false);
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [recoverOpen, setRecoverOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [group, setGroup] = React.useState<LoginGroupId | null>(null);
  const activeUsers = users.filter((u) => u.active);
  const groupUsers = group ? activeUsers.filter((u) => loginGroupOf(u.roleId) === group) : [];
  const { register, handleSubmit, setValue, formState: { errors }, setError } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const pick = (userId: string) => {
    const u = users.find((x) => x.id === userId);
    if (!u) return;
    setSelected(userId);
    setValue("email", u.email, { shouldValidate: true });
    setValue("password", "acesso-local", { shouldValidate: true });
  };

  const chooseGroup = (id: LoginGroupId) => {
    setGroup(id);
    const list = activeUsers.filter((u) => loginGroupOf(u.roleId) === id);
    if (list.length === 1) pick(list[0].id);
    else { setSelected(null); setValue("email", ""); setValue("password", ""); }
  };

  const onSubmit = (v: LoginValues) => {
    const u = users.find((x) => x.email.toLowerCase() === v.email.trim().toLowerCase());
    if (!u) { setError("email", { message: "Conta não encontrada. Seleccione a categoria e o utilizador acima." }); return; }
    if (!u.active) { setError("email", { message: "Esta conta está desactivada." }); return; }
    setLoading(true);
    setTimeout(() => {
      login(u.id, remember);
      useSession.setState({ userId: u.id });
      mutate((d) => pushAudit(d, "entrada", "sessao", null, "Início de sessão"));
      toast.success(`Bem-vindo(a), ${employees.find((e) => e.id === u.employeeId)?.name.split(" ")[0]}`, { description: u.label });
      router.push("/dashboard");
    }, 700);
  };

  return (
    <div className="flex min-h-dvh bg-white text-[#17251e]">
      {/* Lado esquerdo — formulário */}
      <div className="relative flex w-full flex-col px-5 py-6 sm:px-10 lg:w-[46%] lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <Alfa5Logo height={92} surface="light" />
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mx-auto my-auto w-full max-w-[420px] py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#168B55]">Plataforma de Gestão Documental</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">Iniciar sessão</h1>
          <p className="mt-2 text-sm text-slate-500">{BRAND.slogan}</p>



          <div className="mt-8">
            <p className="mb-2.5 text-[13px] font-semibold">Categoria de acesso</p>
            <div role="radiogroup" aria-label="Categoria de acesso" className="grid gap-2">
              {LOGIN_GROUPS.map((g, i) => {
                const Icon = GROUP_ICON[g.id];
                const active = group === g.id;
                return (
                  <motion.button
                    key={g.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-group={g.id}
                    onClick={() => chooseGroup(g.id)}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    whileTap={{ scale: 0.985 }}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow] duration-200",
                      active ? "border-[#168B55] bg-[#E8F5ED] shadow-[0_0_0_3px_rgba(22,139,85,0.12)]" : "border-[#E2E8E4] bg-white hover:border-[#a6d8b8] hover:bg-[#f5f7f6]",
                    )}
                  >
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg transition-colors", active ? "bg-[#168B55] text-white" : "bg-[#E8F5ED] text-[#168B55] group-hover:bg-[#d5eedf]")}><Icon className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold leading-tight">{g.title}</span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-slate-500">{g.description}</span>
                    </span>
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition", active ? "border-[#168B55] bg-[#168B55] text-white" : "border-[#cfd8d3] text-transparent")}><Check className="size-3" /></span>
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence initial={false}>
              {group && groupUsers.length > 1 && (
                <motion.div key={group} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                  <p className="mb-2 mt-4 text-[13px] font-semibold">Seleccione o utilizador</p>
                  <div role="radiogroup" aria-label="Utilizador" className="grid max-h-[260px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 scrollbar-thin sm:grid-cols-2">
                    {groupUsers.map((u) => {
                      const e = employees.find((x) => x.id === u.employeeId);
                      return (
                        <button key={u.id} type="button" role="radio" aria-checked={selected === u.id} data-user={u.id} onClick={() => pick(u.id)} className={cn("flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition", selected === u.id ? "border-[#168B55] bg-[#E8F5ED]" : "border-[#E2E8E4] hover:border-[#a6d8b8] hover:bg-[#f5f7f6]")}>
                          <EmployeeAvatar employee={e} size="xs" />
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-medium">{e?.name}</span>
                            <span className="block truncate text-[11px] text-slate-500">{u.label}</span>
                            {u.delegations.length > 0 && <span className="block truncate text-[10.5px] font-medium text-[#168B55]">{u.delegations.map((d) => DELEGATIONS[d].name).join(" · ")}</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <Field label="Endereço de e-mail" htmlFor="email" error={errors.email?.message}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="email" type="email" autoComplete="username" placeholder="nome.apelido@alfa5.local" className="h-11 bg-white pl-9 text-[#17251e]" aria-invalid={!!errors.email} {...register("email")} />
              </div>
            </Field>
            <Field label="Palavra-passe" htmlFor="password" error={errors.password?.message}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" className="h-11 bg-white pl-9 pr-10 text-[#17251e]" aria-invalid={!!errors.password} {...register("password")} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700" aria-label={show ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-600">
                <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} aria-label="Manter sessão iniciada" className="bg-white" />
                Manter sessão iniciada
              </label>
              <button type="button" onClick={() => setRecoverOpen(true)} className="text-[13px] font-medium text-[#168B55] hover:underline">Recuperar palavra-passe</button>
            </div>
            <Button type="submit" size="lg" className="w-full bg-[#168B55] text-white hover:bg-[#106D42]" disabled={loading}>
              {loading ? <><Loader2 className="animate-spin" /> A entrar…</> : <>Entrar <ArrowRight /></>}
            </Button>
          </form>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">Contas fictícias pré-configuradas, sem credenciais reais. A autenticação será validada pelo servidor numa fase posterior.</p>
        </motion.div>

        <footer className="flex flex-col gap-1 text-[11.5px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span><strong className="text-[#17251e]">{BRAND.company}</strong> · {BRAND.sector}.</span>
          <span>Desenvolvido pela <strong className="text-[#168B55]">{BRAND.developer}</strong></span>
        </footer>
      </div>

      {/* Lado direito — composição institucional */}
      <LoginArtwork />

      <Dialog open={recoverOpen} onOpenChange={setRecoverOpen}>
        <DialogContent size="sm">
          <DialogHeader title="Recuperar palavra-passe" description="Indique o seu e-mail institucional." icon={<KeyRound />} />
          <DialogBody>
            <p className="text-sm text-muted-foreground">A recuperação de palavra-passe é tratada pela equipa de suporte informático. Contacte o Departamento de Tecnologias de Informação para redefinir o seu acesso.</p>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => { setRecoverOpen(false); toast.info("Pedido registado", { description: "Contacte o suporte informático para concluir a redefinição." }); }}>Compreendi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
