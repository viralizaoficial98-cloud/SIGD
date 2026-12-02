import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { RegisterCorrespondenceForm } from "@/components/protocol/register-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Registar saída" };

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader eyebrow="Protocolo electrónico" title="Registar saída" description="Registo de correspondência expedida pela ALFA 5, com numeração automática e comprovativo." actions={<Button variant="outline" asChild><Link href="/protocolo"><ArrowLeft /> Livro de protocolo</Link></Button>} />
      <Card className="p-4 sm:p-6"><RegisterCorrespondenceForm direction="expedida" /></Card>
    </div>
  );
}
