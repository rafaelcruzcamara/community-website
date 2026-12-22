import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import { AcceptInviteForm } from "@/components/auth/AcceptInviteForm";
import { GlassIcon } from "@/components/ui/glass-icon";

export const metadata: Metadata = {
  title: "Aceitar convite | Missão Servos · CMS",
};

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function AcceptInvitePage({ params }: InvitePageProps) {
  const { token } = await params;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col justify-center px-5 py-12">
      <div className="glass-blur mb-6 flex items-center gap-4 rounded-[22px] p-5">
        <GlassIcon icon={MailCheck} tone="emerald" size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Aceitar convite
          </h1>
          <p className="text-sm text-[#b9c0d2]">Missão Servos · CMS</p>
        </div>
      </div>
      <AcceptInviteForm token={token} />
    </main>
  );
}
