import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { requireSession } from "@/modules/identity/guards";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Início | Missão Servos · CMS",
};

export default async function AdminDashboardPage() {
  let session;
  try {
    session = await requireSession();
  } catch {
    redirect("/login");
  }

  return (
    <DashboardView
      userName={session.user.name}
      userRole={session.user.role}
    />
  );
}
