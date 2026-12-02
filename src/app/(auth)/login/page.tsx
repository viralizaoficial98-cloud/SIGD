"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, FlaskConical, KeyRound, Loader2, Lock, Mail } from "lucide-react";
import { BRAND } from "@/config/brand";
import { ROLES } from "@/config/roles";
import { EmployeeAvatar } from "@/components/common/avatar";
import { BrandLogo } from "@/components/common/brand";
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
  const { register, handleSubmit, setValue, formState: { errors }, setError } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const pick = (userId: string) => {
    const u = users.find((x) => x.id === userId);
    if (!u) return;
    setSelected(userId);
    setValue("email", u.email, { shouldValidate: true });
    setValue("password", "demonstracao", { shouldValidate: true });
  };

  const onSubmit = (v: LoginValues) => {
    const u = users.find((x) => x.email.toLowerCase() === v.email.trim().toLowerCase());
    if (!u) { setError("email", { message: "Conta de demonstração não encontrada. Seleccione uma das contas abaixo." }); return; }
    if (!u.active) { setError("email", { message: "Esta conta de demonstração está desactivada." }); return; }
    setLoading(true);
    setTimeout(() => {
      login(u.id, remember);
      useSession.setState({ userId: u.id });
      mutate((d) => pushAudit(d, "entrada", "sessao", null, "Início de sessão (demonstração)"));
      toast.success(`Bem-vindo(a), ${employees.find((e) => e.id === u.employeeId)?.name.split(" ")[0]}`, { description: u.label });
      router.push("/dashboard");
    }, 700);
  };

  return (
    <div className="flex min-h-dvh bg-white text-[#17251e]">
      {/* Lado esquerdo — formulário */}
      <div className="relative flex w-full flex-col px-5 py-6 sm:px-10 lg:w-[46%] lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <BrandLogo height={42} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-amber-800"><span className="size-1.5 animate-pulse rounded-full bg-amber-500" />Ambiente de demonstração</span>
        </div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mx-auto my-auto w-full max-w-[420px] py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#168B55]">{BRAND.platform}</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">Bem-vindo(a) de volta</h1>
          <p className="mt-2 text-sm text-slate-500">Aceda ao {BRAND.fullName}.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <Field label="Endereço de e-mail" htmlFor="email" error={errors.email?.message}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="email" type="email" autoComplete="username" placeholder="nome.apelido@alfa5.demo" className="h-11 bg-white pl-9 text-[#17251e]" aria-invalid={!!errors.email} {...register("email")} />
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

          <div className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <FlaskConical className="size-4 text-[#168B55]" />
              <p className="text-[13px] font-semibold">Contas de demonstração</p>
              <span className="text-xs text-slate-400">— seleccione para preencher</span>
            </div>
            <div className="grid max-h-[248px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 scrollbar-thin sm:grid-cols-2">
              {users.map((u) => {
                const e = employees.find((x) => x.id === u.employeeId);
                return (
                  <button key={u.id} type="button" onClick={() => pick(u.id)} className={cn("flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition", selected === u.id ? "border-[#168B55] bg-[#E8F5ED]" : "border-[#E2E8E4] hover:border-[#a6d8b8] hover:bg-[#f5f7f6]")}>
                    <EmployeeAvatar employee={e} size="xs" />
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium">{ROLES[u.roleId].shortName}</span>
                      <span className="block truncate text-[11px] text-slate-500">{u.label.includes("—") ? `${u.label.split("—")[1].trim()} · ` : ""}{e?.name}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-400">Autenticação simulada: não são utilizadas credenciais reais. Qualquer palavra-passe é aceite para as contas de demonstração.</p>
          </div>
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
          <DialogHeader title="Recuperar palavra-passe" description="Funcionalidade simulada nesta fase." icon={<KeyRound />} />
          <DialogBody>
            <p className="text-sm text-muted-foreground">Na versão de produção, será enviado um código de verificação para o e-mail institucional. Nesta demonstração nenhum e-mail é enviado.</p>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => { setRecoverOpen(false); toast.info("Pedido simulado registado", { description: "Nenhum e-mail foi enviado (demonstração)." }); }}>Compreendi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
