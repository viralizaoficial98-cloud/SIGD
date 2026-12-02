"use client";
import * as React from "react";
import { NativeSelect } from "@/components/ui/input";
import { useData } from "@/stores/data-store";
import { getDepartmentOf } from "@/lib/org";

/** Selector de funcionário agrupado por unidade orgânica. */
export function PersonSelect({ value, onChange, id, placeholder = "Seleccionar…", filter, className, preferred }: { value: string; onChange: (v: string) => void; id?: string; placeholder?: string; filter?: (employeeId: string) => boolean; className?: string; preferred?: string[] }) {
  const employees = useData((s) => s.employees);
  const units = useData((s) => s.units);
  const groups = React.useMemo(() => {
    const map = new Map<string, { label: string; items: typeof employees }>();
    employees.filter((e) => e.status !== "inactivo" && (!filter || filter(e.id))).forEach((e) => {
      const dep = getDepartmentOf(units, e.unitId);
      const key = dep?.id ?? e.unitId;
      if (!map.has(key)) map.set(key, { label: dep?.name ?? "—", items: [] });
      map.get(key)!.items.push(e);
    });
    return Array.from(map.values()).map((g) => ({ ...g, items: g.items.sort((a, b) => (a.position.startsWith("Chefe") || a.position.startsWith("Admin") || a.position.startsWith("Presid") ? -1 : 1) - (b.position.startsWith("Chefe") ? -1 : 1)) }));
  }, [employees, units, filter]);
  const pref = preferred?.map((id) => employees.find((e) => e.id === id)).filter(Boolean) ?? [];
  return (
    <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="">{placeholder}</option>
      {pref.length > 0 && (
        <optgroup label="Sugeridos">
          {pref.map((e) => <option key={`p-${e!.id}`} value={e!.id}>{e!.name} — {e!.position}</option>)}
        </optgroup>
      )}
      {groups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.items.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
        </optgroup>
      ))}
    </NativeSelect>
  );
}
