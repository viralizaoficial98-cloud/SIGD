"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Check, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, UsersRound } from "lucide-react";
import { BRAND } from "@/config/brand";
import { QUICK_ACCESS } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { Alfa5Logo } from "@/components/common/brand";
import { LoginArtwork } from "@/components/layout/login-artwork";
import { ThemeSwitcher } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/menu";
import { loginSchema, type LoginValues } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils/cn";
import { mutate, useData } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import { pushAudit } from "@/services/mock/effects";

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
  const quick = QUICK_ACCESS.flatMap((q) => {
    const u = users.find((x) => x.id === q.userId && x.active);
    return u ? [{ ...q, user: u, employee: employees.find((e) => e.id === u.employeeId) }] : [];
  });
  const { register, handleSubmit, setValue, formState: { errors }, setError } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const pick = (userId: string) => {
    const u = users.find((x) => x.id === userId);
    if (!u) return;
    setSelected(userId);
    setValue("email", u.email, { shouldValidate: true });
    setValue("password", "acesso-local", { shouldValidate: true });
  };

  const onSubmit = (v: LoginValues) => {
    const u = users.find((x) => x.email.toLowerCase() === v.email.trim().toLowerCase());
    if (!u) { setError("email", { message: "Conta não encontrada. Seleccione um dos utilizadores abaixo." }); return; }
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
    <div className="flex min-h-dvh bg-white text-[#17251e] dark:bg-[#0B1A13] dark:text-[#E6EFEA]">
      {/* Lado esquerdo — formulário */}
      <div className="relative flex w-full flex-col px-5 py-6 sm:px-10 lg:w-[46%] lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <Alfa5Logo height={92} surface="auto" />
          <ThemeSwitcher />
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mx-auto my-auto w-full max-w-[420px] py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#168B55] dark:text-[#5cc28a]">Plataforma de Gestão Documental</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">Bem-vindo(a) de volta</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{BRAND.slogan}</p>



          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <Field label="Endereço de e-mail" htmlFor="email" error={errors.email?.message}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="email" type="email" autoComplete="username" placeholder="nome.apelido@alfa5.local" className="h-11 bg-white pl-9 text-[#17251e] dark:bg-white/[0.04] dark:text-[#E6EFEA]" aria-invalid={!!errors.email} {...register("email")} />
              </div>
            </Field>
            <Field label="Palavra-passe" htmlFor="password" error={errors.password?.message}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" className="h-11 bg-white pl-9 pr-10 text-[#17251e] dark:bg-white/[0.04] dark:text-[#E6EFEA]" aria-invalid={!!errors.password} {...register("password")} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label={show ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-600 dark:text-slate-300">
                <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} aria-label="Manter sessão iniciada" className="bg-white dark:bg-transparent" />
                Manter sessão iniciada
              </label>
              <button type="button" onClick={() => setRecoverOpen(true)} className="text-[13px] font-medium text-[#168B55] hover:underline dark:text-[#5cc28a]">Recuperar palavra-passe</button>
            </div>
            <Button type="submit" size="lg" className="w-full bg-[#168B55] text-white hover:bg-[#106D42]" disabled={loading}>
              {loading ? <><Loader2 className="animate-spin" /> A entrar…</> : <>Entrar <ArrowRight /></>}
            </Button>
          </form>
          <div className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <UsersRound className="size-4 text-[#168B55] dark:text-[#5cc28a]" />
              <p className="text-[13px] font-semibold">Seleccionar utilizador</p>
              <span className="hidden text-xs text-slate-400 dark:text-slate-500 sm:inline">— preenche o e-mail automaticamente</span>
            </div>
            <div role="radiogroup" aria-label="Utilizador" className="grid min-w-0 grid-cols-1 gap-1.5" data-testid="utilizadores-entrada">
              {quick.map((q, i) => {
                const active = selected === q.user.id;
                return (
                  <motion.button
                    key={q.user.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-user={q.user.id}
                    onClick={() => pick(q.user.id)}
                    onDoubleClick={() => { pick(q.user.id); void handleSubmit(onSubmit)(); }}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + 0.05 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    whileTap={{ scale: 0.99 }}
                    className={cn(
                      "group flex w-full min-w-0 items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168B55]/40",
                      active
                        ? "border-[#168B55] bg-[#E8F5ED] shadow-[0_0_0_3px_rgba(22,139,85,0.10)] dark:bg-[#168B55]/15"
                        : "border-[#E2E8E4] hover:border-[#a6d8b8] hover:bg-[#f5f7f6] dark:border-white/10 dark:hover:border-[#2f7d55] dark:hover:bg-white/[0.04]",
                    )}
                  >
                    <span className={cn("w-5 shrink-0 font-mono text-[11px] font-semibold tabular-nums", active ? "text-[#168B55] dark:text-[#5cc28a]" : "text-slate-400")}>{String(i + 1).padStart(2, "0")}</span>
                    <EmployeeAvatar employee={q.employee} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold leading-tight">{q.title}</span>
                      <span className="block truncate text-[11.5px] text-slate-500 dark:text-slate-400">{q.employee?.name}</span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">{q.description}</span>
                    </span>
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition", active ? "border-[#168B55] bg-[#168B55] text-white" : "border-[#cfd8d3] text-transparent dark:border-white/20")}><Check className="size-3" /></span>
                  </motion.button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">Contas fictícias pré-configuradas, sem credenciais reais. A autenticação será validada pelo servidor numa fase posterior.</p>
          </div>
        </motion.div>

        <footer className="flex flex-col gap-1 text-[11.5px] text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span><strong className="text-[#17251e] dark:text-[#E6EFEA]">{BRAND.company}</strong> · {BRAND.sector}.</span>
          <span>Desenvolvido pela <strong className="text-[#168B55] dark:text-[#5cc28a]">{BRAND.developer}</strong></span>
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
