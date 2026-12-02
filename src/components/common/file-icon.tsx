import { File, FileImage, FileSpreadsheet, FileText, FileArchive } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { FileKind } from "@/types";

const styles: Record<FileKind, { cls: string; Icon: typeof File; label: string }> = {
  pdf: { cls: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400", Icon: FileText, label: "PDF" },
  docx: { cls: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400", Icon: FileText, label: "DOCX" },
  xlsx: { cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400", Icon: FileSpreadsheet, label: "XLSX" },
  jpg: { cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400", Icon: FileImage, label: "JPG" },
  png: { cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400", Icon: FileImage, label: "PNG" },
  zip: { cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300", Icon: FileArchive, label: "ZIP" },
};

export function FileIcon({ kind, className, size = "md" }: { kind: FileKind; className?: string; size?: "sm" | "md" }) {
  const s = styles[kind] ?? styles.pdf;
  return (
    <span className={cn("inline-grid shrink-0 place-items-center rounded-lg", size === "sm" ? "size-7 [&_svg]:size-3.5" : "size-9 [&_svg]:size-[18px]", s.cls, className)} title={s.label} aria-label={`Ficheiro ${s.label}`}>
      <s.Icon />
    </span>
  );
}

export function fileKindFromName(name: string): FileKind {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "docx" || ext === "doc") return "docx";
  if (ext === "xlsx" || ext === "xls" || ext === "csv") return "xlsx";
  if (ext === "jpg" || ext === "jpeg") return "jpg";
  if (ext === "png" || ext === "webp" || ext === "gif") return "png";
  if (ext === "zip" || ext === "rar") return "zip";
  return "pdf";
}
