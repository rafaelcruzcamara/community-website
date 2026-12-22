import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Entrar | Painel Editorial — Missão Servos",
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
          Entrar no painel
        </h1>
        <p className="mt-2 text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
          Acesso restrito à equipe autorizada da Missão Servos do Espírito
          Santo.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
