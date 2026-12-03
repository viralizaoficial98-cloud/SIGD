"use client";
import * as React from "react";
import { PenLine, Upload } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/menu";
import type { UserSignature } from "@/types";
import { SignaturePad } from "./signature-pad";
import { SignatureUpload } from "./signature-upload";

/** Desenhar ou carregar a assinatura. Devolve a imagem e a origem. */
export function SignatureEditor({ onConfirm, confirmLabel, defaultTab = "desenhar" }: { onConfirm: (dataUrl: string, source: UserSignature["source"]) => void; confirmLabel?: string; defaultTab?: "desenhar" | "carregar" }) {
  return (
    <Tabs defaultValue={defaultTab}>
      <TabsList className="mb-3">
        <TabsTrigger value="desenhar"><PenLine className="size-4" /> Desenhar</TabsTrigger>
        <TabsTrigger value="carregar"><Upload className="size-4" /> Carregar Ficheiro</TabsTrigger>
      </TabsList>
      <TabsContent value="desenhar"><SignaturePad onConfirm={(u) => onConfirm(u, "desenhada")} confirmLabel={confirmLabel} /></TabsContent>
      <TabsContent value="carregar"><SignatureUpload onConfirm={(u) => onConfirm(u, "carregada")} confirmLabel={confirmLabel} /></TabsContent>
    </Tabs>
  );
}

/** Pré-visualização de uma assinatura sobre fundo branco. */
export function SignatureImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return <img src={src} alt={alt} className={className ?? "h-14 w-auto max-w-full object-contain"} draggable={false} />;
}
