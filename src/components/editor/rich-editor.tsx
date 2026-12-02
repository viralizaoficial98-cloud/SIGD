"use client";
import * as React from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Heading1, Heading2, Italic, List, ListOrdered, Minus, Quote, Redo2, Table2, Underline as UIcon, Undo2,
} from "lucide-react";
import { Tooltip } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";

function ToolBtn({ label, active, onClick, children, disabled }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <Tooltip content={label}>
      <button type="button" aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={cn("grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40 [&_svg]:size-4", active && "bg-accent text-primary")}>
        {children}
      </button>
    </Tooltip>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const sep = <span className="mx-1 h-5 w-px bg-border" />;
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-card/95 px-2 py-1.5 backdrop-blur">
      <ToolBtn label="Anular" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}><Undo2 /></ToolBtn>
      <ToolBtn label="Refazer" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}><Redo2 /></ToolBtn>
      {sep}
      <ToolBtn label="Título" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 /></ToolBtn>
      <ToolBtn label="Subtítulo" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 /></ToolBtn>
      <ToolBtn label="Negrito" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></ToolBtn>
      <ToolBtn label="Itálico" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></ToolBtn>
      <ToolBtn label="Sublinhado" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UIcon /></ToolBtn>
      {sep}
      <ToolBtn label="Alinhar à esquerda" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft /></ToolBtn>
      <ToolBtn label="Centrar" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter /></ToolBtn>
      <ToolBtn label="Alinhar à direita" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight /></ToolBtn>
      <ToolBtn label="Justificar" active={editor.isActive({ textAlign: "justify" })} onClick={() => editor.chain().focus().setTextAlign("justify").run()}><AlignJustify /></ToolBtn>
      {sep}
      <ToolBtn label="Lista" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List /></ToolBtn>
      <ToolBtn label="Lista numerada" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered /></ToolBtn>
      <ToolBtn label="Citação" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote /></ToolBtn>
      <ToolBtn label="Linha horizontal" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus /></ToolBtn>
      <ToolBtn label="Inserir tabela" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 /></ToolBtn>
    </div>
  );
}

export function RichEditor({ value, onChange, placeholder = "Escreva o conteúdo do documento…", className, minHeight = 320 }: { value: string; onChange: (html: string) => void; placeholder?: string; className?: string; minHeight?: number }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
      Table.configure({ resizable: false }),
      TableRow, TableHeader, TableCell,
    ],
    content: value,
    editorProps: { attributes: { class: "tiptap doc-content px-5 py-4", style: `min-height:${minHeight}px`, "aria-label": "Editor de conteúdo" } },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });

  // Sincroniza quando o valor muda externamente (ex.: aplicar modelo).
  React.useEffect(() => {
    if (editor && value !== editor.getHTML()) editor.commands.setContent(value, false);
  }, [value, editor]);

  return (
    <div className={cn("overflow-hidden rounded-xl border border-input bg-card focus-within:ring-2 focus-within:ring-ring/30", className)}>
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b border-border" />}
      <div className="max-h-[560px] overflow-y-auto scrollbar-thin">
        {editor ? <EditorContent editor={editor} /> : <div className="skeleton m-4 rounded-md" style={{ height: minHeight - 40 }} />}
      </div>
    </div>
  );
}
