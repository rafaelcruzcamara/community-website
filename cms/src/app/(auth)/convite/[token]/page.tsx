import type { Metadata } from "next";
import { AcceptInviteForm } from "@/components/auth/AcceptInviteForm";

export const metadata: Metadata = {
  title: "Aceitar convite | Painel Editorial — Missão Servos",
};

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function AcceptInvitePage({ params }: InvitePageProps) {
  const { token } = await params;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
          Aceitar convite
        </h1>
        <p className="mt-2 text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
          Defina seu nome e uma senha pessoal para acessar o Painel Editorial.
        </p>
      </div>
      <AcceptInviteForm token={token} />
    </main>
  );
}
