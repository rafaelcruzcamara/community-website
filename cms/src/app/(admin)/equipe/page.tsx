import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeamManager } from "@/components/identity/TeamManager";
import { AppApiError } from "@/lib/api-error";
import { requireRole } from "@/modules/identity/guards";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Equipe e Convites | Painel Editorial — Missão Servos",
};

export default async function TeamPage() {
  try {
    await requireRole("owner");
  } catch (error) {
    if (error instanceof AppApiError && error.code === "UNAUTHENTICATED") {
      redirect("/login");
    }
    redirect("/");
  }

  return <TeamManager />;
}
