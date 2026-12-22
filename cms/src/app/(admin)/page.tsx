import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { requireSession } from "@/modules/identity/guards";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Início | Painel Editorial — Missão Servos",
};

export default async function AdminDashboardPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect("/login");
  }

  return <DashboardView userRole={session.user.role} />;
}
