import { cn } from "@/lib/utils/cn";
import type { Employee } from "@/types";

const sizes = { xs: "size-6 text-[10px]", sm: "size-8 text-[11px]", md: "size-9 text-xs", lg: "size-12 text-sm", xl: "size-16 text-lg" };

export function EmployeeAvatar({ employee, size = "sm", className, ring }: { employee?: Pick<Employee, "initials" | "avatarHue" | "name"> | null; size?: keyof typeof sizes; className?: string; ring?: boolean }) {
  if (!employee) return <span className={cn("inline-grid shrink-0 place-items-center rounded-full bg-muted text-muted-foreground", sizes[size], className)}>?</span>;
  const hue = employee.avatarHue;
  return (
    <span
      className={cn("inline-grid shrink-0 select-none place-items-center rounded-full font-semibold", ring && "ring-2 ring-card", sizes[size], className)}
      style={{ background: `hsl(${hue} 38% 90%)`, color: `hsl(${hue} 55% 24%)` }}
      title={employee.name}
      aria-label={employee.name}
    >
      {employee.initials}
    </span>
  );
}

export function AvatarStack({ employees, max = 4, size = "xs" }: { employees: (Employee | undefined)[]; max?: number; size?: keyof typeof sizes }) {
  const list = employees.filter(Boolean) as Employee[];
  return (
    <div className="flex -space-x-1.5">
      {list.slice(0, max).map((e) => <EmployeeAvatar key={e.id} employee={e} size={size} ring />)}
      {list.length > max && <span className={cn("inline-grid place-items-center rounded-full bg-muted font-medium text-muted-foreground ring-2 ring-card", sizes[size])}>+{list.length - max}</span>}
    </div>
  );
}
