import { PageKeySchema } from "@missao-servos/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBlocksEditor } from "@/components/editor/PageBlocksEditor";

export const metadata: Metadata = {
  title: "Editor de Página | Painel Editorial — Missão Servos",
};

interface PageProps {
  params: Promise<{ pageKey: string }>;
}

export default async function EditPageRoute({ params }: PageProps) {
  const { pageKey } = await params;
  const parsed = PageKeySchema.safeParse(pageKey);
  if (!parsed.success) {
    notFound();
  }
  return <PageBlocksEditor pageKey={parsed.data} />;
}
